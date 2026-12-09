# Codeopolis phone coding editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add optional, real-Python assembly practice and one faded exercise without changing the existing typed, career, city or mastery flows.

**Architecture:** A dependency-free classic-script model and small prompt-scoped DOM controller share the existing judge via a narrow Challenge attachment. Exercise data, practice drafts and evidence stay separate from the main state.

**Tech Stack:** Vanilla JavaScript and CSS, existing Pyodide judge, Node VM tests, Playwright where available.

**Spec:** [Approved phone editor design](../specs/2026-12-09-phone-coding-editor-design.md).

## Global Constraints

- Existing typed Challenge and Mock remain available and retain current rewards; assembly is assisted practice and calls no scoring, history or reward mutation.
- Three eligible challenges, short tappable chunks, Undo, editable indentation, one follow-up with a meaningful blank, and versioned local drafts.
- No dependencies in the app, map/HUD, atlas, city systems, or save migration. Preserve the raw and bundled entry points.

## Review Focus

- Worker-ready renders and challenge changes must not hide the panel or paint a stale result (controller test).
- Empty, sparse, timed-out or partial result lists must not pass (model tests).
- Invalid persisted IDs, duplicates, indentation and stale versions must be sanitized (model tests).
- Visible examples may show feedback; private tests never reveal actual or expected values (model/controller tests).
- Opening the keyboard must not erase the gap or authored draft, and tap controls must not require drag (browser journey).

---

### Task 1: Assembly model and vetted content

**Files:** `src/curriculum/phone-practice.js`, `tests/phone-practice.mjs`.

**Interfaces:** Export `window.CodeopolisPhonePractice` with exercise lookup by challenge ID, sanitization, immutable actions, source assembly, strict judge-result classification, and localStorage draft helpers. An exercise owns its stable ID/version, short labels, signature, tile IDs/lines and test-provider key. A draft owns only its selected tile order, per-tile indent and optional gap text.

- [ ] Write failing model tests for three exercise mappings, recoverable persisted input, correct Python assembly and reorder/indent/undo inputs, and strict judge results.
- [ ] Run `node tests/phone-practice.mjs`; verify it fails before the module exists.
- [ ] Implement the dependency-free model with Contains Duplicate, Search Insert Position and Valid Anagram; add a new positive-only duplicate variant with a filter at the critical condition.
- [ ] Run the model tests, including successful and incorrect executable code against the authored fixtures.

### Task 2: Mount scoped practice view and verify the real worker

**Files:** `src/platform/phone-practice-ui.js`, `phone-practice.css`, `index.html`, `scripts/run-validation-tests.mjs`, and a dedicated browser test.

**Interfaces:** Challenge controller reads selected challenge and calls `judge(challenge, source, cases)` through narrow injected functions or its classic-script globals; it does not call `submitCode`, `persist`, reward, or mastery. Assistant mode only attaches to a real eligible Challenge and restores the typed UI when closed.

- [ ] Write the browser journey and runner registration: open an eligible challenge in portrait, create a wrong order, fix it, solve using genuine Python, reload/resume, do the faded exercise, and confirm authored draft and progression remain unchanged. Add pure strict-verdict fixtures where browser errors are impractical to induce.
- [ ] Confirm the journey detects missing UI before implementation where a browser is available.
- [ ] Implement the non-drag UI with real buttons; manage draft/focus, keyboard and safe-area, incomplete input, duplicate clicks, pending and stale async results.
- [ ] Run the standard Node regression suite, syntax checks and production bundler/audit. Exercise both raw and bundled entry points through a real worker where available. Check 320/390/430 CSS pixel widths and a wider typed layout. Do not represent emulation as native Safari or Scriptable.
- [ ] Publish a separate review PR and record exact verification, known limitations and overlaps in the shared build log. Do not merge or deploy automatically.
