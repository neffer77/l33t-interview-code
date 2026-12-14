# Ordinary City Build catalog motion and focus

Scope: [UX polish #271](https://github.com/neffer77/l33t-interview-code/issues/271). The ordinary Build catalog is the sheet players reopen after placing their first building. The earned starter comparison remains separate.

## Why this change

On a 390×420 touch viewport, solve Two Sum in Python, choose the earned Recovery Park, make a paid placement, and reload. The ordinary Build launcher didn't expose whether its sheet was open; keyboard activation left focus outside the sheet, and closing from inside lost focus. The first visible City targets must remain usable even through the sheet entrance.

- Fade in over 140 ms without moving the panel, Close, or the building controls. Motion is opt-in via the system's no-preference setting; reducing motion removes it entirely. Close is immediate so the map controls are available again.
- Treat Build as a disclosure. Explicit Build moves focus to Close, and deliberate Close or Escape in the sheet returns it to Build without scrolling. Automatic opening/closing and resource redraw do not apply those handoffs.
- Keep exact atlas crops, the first-building comparison, City tabs, placement, and saved rewards as they were. Do not add timers or an interaction lock to play a transition.

## Acceptance

Use the real paid-park route at 390×420 in normal and reduced motion, and the paid-house route at 390×844. Test the existing starter art and both choices, ordinary catalog art and fallback, visible 44px Close, and City/HUD/optional job hits. Test keyboard activation, disclosure state, local Escape, repeat open, and unchanged state. Use real trusted taps on Close and the first actionable control while the fade is held by the browser test. The test intercepts only the action's click before it mutates the city, not the Close. Scope evidence is browser compatibility, not native iPhone testing.
