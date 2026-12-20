# Make the first welcome reachable before City loads

- Reproduce at 320×390 and short landscape with the City renderer held. A normal touch must hit Start building before releasing the renderer; no test-only keyboard fallback in the shortest touch route.
- Keep the existing welcome copy and completion behavior. Bound the card inside the safe viewport; only its explanation scrolls, leaving Start building visible with a 44px minimum. Keep existing Code/City selection and legacy-startup shielding.
- Verify keyboard activation, ordinary touch and draft persistence, plus the existing real cold Python pass and City recovery. Run the short welcome cases against the packaged candidate and public Pages. No map default change.
