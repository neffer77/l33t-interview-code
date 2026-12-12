# Compact art in the regular City Build catalog

**Goal:** Let players see each actual building before they pick it, without putting a bigger sheet in the way of play. [Art backlog #213](https://github.com/neffer77/l33t-interview-code/issues/213) · [Short-phone regression #232](https://github.com/neffer77/l33t-interview-code/issues/232).

**Design:** Draw the exact loaded Tier I atlas crop inline in each ordinary catalog title. Retain the existing icon if there is no dedicated frame. No new art or downloads, no additional labels, and no changes to prices, locks, training, order or saves. Continue using the original starter comparison and no extra art there.

- [x] Reproduce missing thumbnails on the real 390×420 Two Sum, park, construction, reload and Build route.
- [ ] Show compact, decorative, aspect-preserving art; compare all native-size pixels to loaded frames.
- [ ] Check real missing-frame fallback, reachability, titles, cost and training controls, and unchanged save. Keep typed house, typed park and Assemble park routes.
- [ ] Require exact hosted PR and public rollout before counting the release.
