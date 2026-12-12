# One-tap comparisons in the Assemble gap

The existing Repeated positive condition now has full `<=`, `>=`, `==` and `!=` keys beside the focused input, with ordinary `<`, `>` and parentheses retained. All options are neutral. A tap inserts or replaces at the current selection without moving focus away. The entire token must fit the existing 120-character limit; an over-limit tap leaves the draft and cursor alone.

- [320×335 phone-sized viewport](gap-comparison-320x335.png)
- [390×500 phone-sized viewport](gap-comparison-390x500.png)

These are screenshots after the test authored the condition, not a starter hint. True browser taps rejected strict inequality with the real Python judge, replaced the wrong operator with one `<=` tap, and passed after reloading at the same short height. The test also checks atomic overflow rejection, replacement at the cap and no City or typed Code changes. These tests simulate short browser space; they do not test a native software keyboard.
