# Codeopolis Home Screen icon implementation plan

**Goal:** Give a saved Codeopolis shortcut a recognizable city mark and keep its launch inside the game’s GitHub Pages subpath. See [art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213).

**Approach:** Use a simple authored isometric tile with a warm house and a park tree. Keep foreground details large enough for launcher scale rather than using a screenshot or a cropped sprite. Export opaque PNGs for Android/iOS and keep a smaller, independently checked maskable foreground inside the launcher's safe circle. A static manifest link helps early discovery and the delayed bootstrap keeps a fallback without creating a duplicate.

- [x] Expose the existing empty/missing icon wiring with a regression. Use one app manifest and explicit Apple touch and regular icon links without changing the existing launch URL or scope.
- [x] Check actual icons, MIME, dimensions, crop safety and the manifest/start URL at the published subpath. Use a 390px browser and enter City from the real start page.
- [x] Confirm the app shell’s existing cache scope and that updates can fetch the new manifest. Do not change save keys or promise offline play, unlocks or storage migration.
- [x] Save small-scale art proof and run regression, syntax, R9 and production payload checks. Verify public build separately.

## Design and delivery

[Launcher preview at 32px, 64px and circular crop](../../evidence/2026-12-11-home-screen-icon/launcher-icon-preview.png). The authored [SVG](../../../assets/app/codeopolis-icon.svg) uses the existing house-and-park color vocabulary, simplified to keep a recognizable roof and tree at tiny sizes. The vector is the SVG favicon and the source for the 192/512px Android PNGs and 180px Apple touch icon. For the separate opaque maskable export, scale the city group to 81% about (32,32) before rasterizing at 512px. Its foreground is within a 197.0px radius, comfortably within [the W3C 40% radius](https://www.w3.org/TR/appmanifest/#icon-masks) of 204.8px.

One static manifest and one static Apple touch icon are available on load. The historical delayed bootstrap still supplies a fallback only if no manifest link is present. The same relative scope and start URL resolve to /l33t-interview-code/index.html?source=pwa. The worker file already shipped; its shell now lists the assets and treats manifest updates as network-first. A clean staged run did not automatically register that older lazy worker, so this change verifies the shipped cache configuration without starting a worker or promising offline play.

## Verification and save boundary

Before: the production bundle’s dynamically inserted manifest returned an empty icon array; the static link assertion also failed. After: a real 390px Chromium browser read one manifest, downloaded and decoded all four PNGs, confirmed the SVG and cache paths, launched the exact start URL under the subpath, and entered the real City renderer. Chromium reported no installability errors. The normal first-run Code cover can temporarily hide the nav, so the probe verifies entry boot and uses the same City router; it does not claim to test a launcher tap or the visible native install sheet. All 82 regressions, R9, syntax and the production payload audit passed locally. Production bundle added about 55.5 KiB of repository-hosted payload.

No storage keys, timers or reward logic were changed. [WebKit’s save behavior](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/#web-apps) does not promise that Safari browser-local data will appear in a new standalone app. The existing City, drafts and wait timer are separate concerns. Until a physical iPhone proves continuity, keep playing in the original browser for that save. [iOS 26 can create a browser-only shortcut](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/#every-site-can-be-a-web-app-on-ios-and-ipados). The visible icon and start path are verified independently from native installation.
