# See the first house and park before choosing

[Before](before.jpg) · [After](after.jpg), both at 390 × 500 from a real
Two Sum win and **Choose your first building**.

An emoji and repeated price used to stand in for the two buildings. Now the
Housing Block’s pitched roof and Recovery Park’s open paths and beds are
visible next to their actual effects and prices. **Build house** and
**Build park** are separate 44px buttons. The labels shorten what the button
said, not what it does or what either option costs. The ordinary Build catalog
still appears below and keeps its prior cards.

The two previews draw the loaded atlas frames `bld-house-1` and
`bld-park-1`. These are the same frames the map renderer uses for the built
Tier I structures. Both use a constrained, aspect-preserving preview so the
city canvas’s wider layout cannot distort them. On shorter phone layouts,
art sits next to the title to preserve room for the effects and controls. If a
frame is unavailable the existing icon and labels still work. No additional
runtime image downloads or art generation are needed.

The browser probe compares both previews pixel-for-pixel to their loaded
atlas frames and verifies visible titles, effects and touch buttons before
scrolling. It follows the chosen structure to the real City plot, waits for
normal construction to finish, checks the map frame and reload, and confirms
that the next job remains voluntary and that the ordinary catalog has no
starter previews. Typed and Assemble reward routes use the real Python judge.
Local tight-viewport checks use the normal game and real touches with a local
text-entry workaround for a Chromium editor crash; the hosted probe uses its
normal browser input. This is browser evidence, not physical iPhone testing.
