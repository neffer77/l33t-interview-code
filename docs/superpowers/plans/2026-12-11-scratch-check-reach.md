# Keep Check Python reachable while typing

The delayed practice editor puts Check Python in a regular row. On a short 320×335 simulated touch viewport, scrolling the focused editor into view sent the button center to y=-41. The original acceptance test blurred the editor and let Playwright auto-scroll the button into view, so it couldn't catch this.

- Extend the existing 48-hour practice acceptance test. Shrink the viewport while editing, bring the textarea into view without blurring it, and hit-test the single Check Python button. Tap its actual screen coordinates and keep the real Python, first-result and draft checks.
- Reuse the existing narrow Code action row rather than adding a second button or changing the editor, judge, save or scoring. Verify the regression on the production bundle and run normal hosted release checks.
- The reduced viewport tests touch reach, not the native iPhone keyboard. Keep the native phone and uncoached learning checks in [#192](https://github.com/neffer77/l33t-interview-code/issues/192).
