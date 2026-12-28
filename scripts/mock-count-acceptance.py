#!/usr/bin/env python3
"""Compare phone mock launch labels to real live and scored queues."""
import argparse
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from startup_diagnostics import watch_startup, startup_failure

TWO_SUM = """def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
    return []
"""
PARENS = """def is_valid(s):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False
    return not stack
"""
DURATIONS = (30, 45, 60)
CAPS = {30: 2, 45: 3, 60: 4}


def tab(page, name):
    page.get_by_text(name, exact=True).filter(visible=True).last.tap(timeout=12000)


def start(page, url, failures=None):
    # Shared with mock-assemble-acceptance. Preserve its two-argument entry
    # point and install diagnostics before navigation if the caller has none.
    if failures is None:
        failures = watch_startup(page)
    try:
        page.goto(url+("&" if "?" in url else "?")+"start=code", wait_until="domcontentloaded", timeout=45000)
        expect(page.locator("#mobileStartup")).to_be_hidden(timeout=40000)
    except Exception as error:
        raise AssertionError(f'Mock startup failed: {startup_failure(page, failures)}') from error
    button = page.get_by_role("button", name="Start building", exact=True)
    if button.is_visible():
        button.tap(timeout=10000)
    expect(page.get_by_role("heading", name="Two Sum", exact=True)).to_be_visible(timeout=15000)
    expect(page.get_by_text("Attempts 0 · passes 0", exact=True)).to_be_visible()
    return failures


def launch(page, minutes, count):
    tab(page, "Interview")
    expect(page.get_by_role("heading", name=re.compile("Mock Interview Center"))).to_be_visible(timeout=15000)
    button = page.locator("#mockTab").get_by_role("button", name=re.compile(rf"^{minutes} min · "))
    label = button.inner_text()
    advertised = re.fullmatch(rf"{minutes} min · (\d+) problem(?:s)?", label)
    assert advertised, f"Could not parse the mock launch label: {label!r}"
    button.tap()
    expect(page.locator("#challengeTab")).to_be_visible()
    tab(page, "Interview")
    expect(page.get_by_role("heading", name=re.compile("Live Mock Interview"))).to_be_visible()
    actual = page.locator("#mockTab .mock-problem").count()
    assert int(advertised[1]) == actual, f"{label} advertised {advertised[1]} but the live {minutes}-minute queue has {actual}"
    assert actual == count, (minutes, actual, count)
    expect(page.locator("#mockTab .mock-header")).to_contain_text(f"0/{actual} solved · {minutes} minute block")
    return page.locator("#mockTab .mock-problem").all_text_contents()


def submit(page, source, failures):
    editor = page.locator("#challengeTab #editor")
    editor.fill(source)
    editor.blur()
    try:
        expect(page.get_by_text(re.compile(r"^Ready\. \d+ visible tests"))).to_be_visible(timeout=65000)
    except Exception as error:
        raise AssertionError(f"Mock Python readiness failed: {startup_failure(page, failures)}") from error
    page.get_by_role("button", name="Submit mission", exact=True).tap()
    overlay = page.locator("#rewardOverlay.show")
    expect(overlay).to_contain_text("MISSION SOLVED", timeout=35000)
    overlay.get_by_role("button", name="Close", exact=True).tap()


def finish(page):
    page.get_by_role("button", name="End & score interview", exact=True).tap()
    expect(page.get_by_role("heading", name=re.compile("Mock Interview Center"))).to_be_visible()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--chromium-path")
    parser.add_argument("--proxy-server")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        launch_args = ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
        if args.proxy_server:
            launch_args += [f"--proxy-server={args.proxy_server}", "--proxy-bypass-list=localhost,127.0.0.1"]
        browser = playwright.chromium.launch(executable_path=args.chromium_path, args=launch_args)
        for minutes in DURATIONS:
            context = browser.new_context(viewport={"width": 390, "height": 550}, is_mobile=True, has_touch=True,
                                          device_scale_factor=1, reduced_motion="reduce", service_workers="block")
            page = context.new_page()
            failures=watch_startup(page)
            start(page, args.url, failures)
            problems = launch(page, minutes, 1)
            assert "Two Sum" in problems[0], problems
            print(f"Fresh mock {minutes} min: advertised and live queue 1/1 (Two Sum): OK", flush=True)
            if minutes != 30:
                context.close()
                continue
            failures.clear()
            try:
                page.reload(wait_until="domcontentloaded")
                expect(page.locator("#mobileStartup")).to_be_hidden(timeout=40000)
            except Exception as error:
                raise AssertionError(f'Mock reload startup failed: {startup_failure(page, failures)}') from error
            tab(page, "Interview")
            expect(page.locator("#mockTab .mock-header")).to_contain_text("0/1 solved · 30 minute block")
            assert page.locator("#mockTab .mock-problem").all_text_contents() == problems
            page.locator("#mockTab .mock-problem").first.tap()
            submit(page, TWO_SUM, failures)
            tab(page, "Interview")
            expect(page.locator("#mockTab .mock-header")).to_contain_text("1/1 solved · 30 minute block")
            finish(page)
            expect(page.locator("#mockTab .history").get_by_text(re.compile("1/1 solved · 100% accuracy"))).to_be_visible()
            page.screenshot(path=args.out / "mock-count-scored.png")
            # A real second judge pass, not an imported or injected progression state.
            tab(page, "Learn")
            page.get_by_role("button", name="Practice highest priority", exact=True).tap(timeout=15000)
            expect(page.get_by_role("heading", name="Valid Parentheses", exact=True)).to_be_visible(timeout=15000)
            submit(page, PARENS, failures)
            for progressed_minutes in DURATIONS:
                visible = launch(page, progressed_minutes, min(3, CAPS[progressed_minutes]))
                assert len(visible) == len(set(visible)), visible
                print(f"Progressed mock {progressed_minutes} min: advertised and live queue {len(visible)}: OK", flush=True)
                finish(page)
            page.screenshot(path=args.out / "mock-count-progressed.png")
            context.close()
        browser.close()


if __name__ == "__main__":
    main()
