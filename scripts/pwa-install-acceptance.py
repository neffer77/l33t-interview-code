#!/usr/bin/env python3
"""Verify the packaged app entry and install images at the real Pages subpath."""
import argparse
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import Error, expect, sync_playwright


def run(browser, args):
    base = args.url.rstrip("/") + "/"
    assert urlsplit(base).path == "/l33t-interview-code/", base
    context = browser.new_context(viewport={"width": 390, "height": 700},
                                  is_mobile=True, has_touch=True, device_scale_factor=1)
    if args.phaser:
        context.route("https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js",
                      lambda route: route.fulfill(path=args.phaser, content_type="application/javascript"))
    page = context.new_page()
    failures = []

    def record(response):
        path = urlsplit(response.url).path
        if response.status >= 400 and ("/assets/app/" in path or path.endswith("/manifest.webmanifest")):
            failures.append((response.status, response.url))

    page.on("response", record)
    page.goto(base, wait_until="domcontentloaded", timeout=60000)
    manifest_link = page.locator('link[rel~="manifest"]')
    expect(manifest_link).to_have_count(1)
    manifest_url = urljoin(base, manifest_link.get_attribute("href"))
    result = context.request.get(manifest_url)
    assert result.ok and "json" in result.headers.get("content-type", ""), result.status
    manifest = result.json()
    assert urljoin(manifest_url, manifest["scope"]) == base, manifest
    launch = urljoin(manifest_url, manifest["start_url"])
    assert launch == urljoin(base, "index.html?source=pwa"), launch
    assert manifest["display"] == "standalone"
    assert [(x["sizes"], x["purpose"]) for x in manifest["icons"]] == [
        ("192x192", "any"), ("512x512", "any"), ("512x512", "maskable")
    ], manifest["icons"]
    touch = page.locator('link[rel="apple-touch-icon"]')
    expect(touch).to_have_count(1)
    icon_url = urljoin(base, page.locator('link[rel="icon"]').get_attribute("href"))
    assert icon_url.startswith(base)
    response = context.request.get(icon_url)
    assert response.ok and response.headers.get("content-type", "").startswith("image/svg+xml")
    images = [(urljoin(manifest_url, f["src"]), int(f["sizes"].split("x")[0]), f["purpose"])
              for f in manifest["icons"]]
    images.append((urljoin(base, touch.get_attribute("href")), 180, "touch"))
    for url, size, purpose in images:
        assert url.startswith(base), url
        response = context.request.get(url)
        assert response.ok and response.headers.get("content-type", "").startswith("image/png"), url
        metrics = page.evaluate("""async ({url,maskable}) => {
          const img=new Image(); img.src=url; await img.decode();
          if(!maskable) return {w:img.naturalWidth,h:img.naturalHeight};
          const n=img.naturalWidth,c=document.createElement('canvas');
          c.width=c.height=n;
          const ctx=c.getContext('2d'); ctx.drawImage(img,0,0);
          const d=ctx.getImageData(0,0,n,n).data;
          let max=0,opaque=true,foreground=0;
          for(let i=0;i<d.length;i+=4){
            if(d[i+3]!==255)opaque=false;
            if(d[i]===d[0]&&d[i+1]===d[1]&&d[i+2]===d[2])continue;
            const k=i/4, x=k%n+.5-n/2,y=Math.floor(k/n)+.5-n/2;
            max=Math.max(max,Math.hypot(x,y));foreground++;
          }
          return {w:n,h:img.naturalHeight,opaque,max,foreground};
        }""", {"url": url, "maskable": purpose == "maskable"})
        assert metrics["w"] == metrics["h"] == size, (url, metrics)
        if purpose == "maskable":
            assert metrics["opaque"] and metrics["foreground"] > 10000 and metrics["max"] < .40 * size, metrics
            print(f"Maskable foreground radius {metrics['max']:.1f}px / allowed {size * .40:.1f}px", flush=True)

    page.goto(launch, wait_until="domcontentloaded", timeout=60000)
    assert page.url == launch, page.url
    # The first-run Code cover can hide the tab bar while Python starts. Verify
    # this exact launch reaches the real game, then use the normal City router.
    page.wait_for_function("""() => !!window.Codeopolis?.game?.world
      && !!window.Codeopolis?.ionicShell?.go
      && !!document.querySelector('#codeopolisIonicShell')""", timeout=40000)
    page.evaluate("() => Codeopolis.ionicShell.go('city')")
    expect(page.locator("#codeopolisIonicShell")).to_have_attribute("data-view", "city")
    expect(page.locator("#phaserCityHost canvas")).to_be_visible(timeout=45000)
    page.wait_for_function("""() => {
      const p=window.Codeopolis?.phaserCity;
      return !!p?.game?.scene?.getScene?.('CodeopolisCity')?.sys?.isActive?.();
    }""", timeout=30000)
    expect(manifest_link).to_have_count(1)  # Also after the older late bootstrap ran.
    # The existing lazy registration can be absent on clean launch. Inspect the
    # shipped worker links without registering a worker or asserting offline play.
    worker = context.request.get(urljoin(base, "sw.js"))
    assert worker.ok, worker.status
    core = worker.text().split("const CORE=[", 1)[1].split("];", 1)[0]
    for url in [manifest_url, icon_url, *(i[0] for i in images)]:
        assert f"'./{url.removeprefix(base)}'" in core, (url, core)
    assert not failures, failures

    cdp = context.new_cdp_session(page)
    reported = cdp.send("Page.getAppManifest")
    assert reported["url"] == manifest_url and not any(e.get("critical") for e in reported["errors"]), reported
    try:
        guidance = cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]
        print("Chromium installability errors:", guidance, flush=True)
        assert not guidance, guidance
    except Error as exc:
        if "wasn't found" not in str(exc):
            raise
        print("This Chromium does not expose Page.getInstallabilityErrors.", flush=True)

    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(args.out / "pwa-city-390.png"), animations="disabled")
        preview = context.new_page()
        normal = next(i[0] for i in images if i[2] == "any")
        mask = next(i[0] for i in images if i[2] == "maskable")
        preview.set_content(f"""
          <div style="display:flex;align-items:center;justify-content:center;gap:20px;width:350px;height:144px;background:#e3e8f0">
            <img alt="32 pixel launcher mark" src="{normal}" width="32" height="32" style="border-radius:8px">
            <img alt="64 pixel launcher mark" src="{normal}" width="64" height="64" style="border-radius:15px">
            <img alt="96 pixel circle mask preview" src="{mask}" width="96" height="96" style="border-radius:50%">
          </div>""")
        preview.evaluate("() => Promise.all(Array.from(document.images, img => img.decode()))")
        preview.locator("div").screenshot(path=str(args.out / "launcher-icon-preview.png"))
    print(f"PWA launcher verified at {launch}: 4 PNGs, SVG, cache links, single manifest and real City rendering.", flush=True)
    context.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--url", required=True)
    cli.add_argument("--out", type=Path)
    cli.add_argument("--phaser", type=Path)
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox", "--enable-webgl", "--use-gl=angle",
                                          "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        run(browser, args)
        browser.close()
