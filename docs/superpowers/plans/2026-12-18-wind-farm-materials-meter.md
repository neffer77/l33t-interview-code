# Wind Farm Materials meter

A real judged completion of a named Materials job opened from Wind Farm Build should return to the same card. State what that job actually earned and show the farm's current Materials earned / threshold. Keep spendable Materials and the farm's explicit Research step separate.

1. Extend the city-training model test: named catalog-origin Materials completion, exact resource grant, no grant on replay or when the solve earns another resource, live threshold and balances after save/reload. Regular training and old saves keep their current behavior.
2. Store only a scoped consequence from the existing reward ledger; never grant resources in the meter. Render it next to the Wind Farm title. Normal Build reopen restores the pending farm review; other explicit catalog targets take priority. No automatic purchase or research.
3. Extend the real judge short-phone test to check rendered numbers against ledger data, purchase/research and touch controls, reload, and replay. Run normal regression / hosted Validate. Coordinate from [the public playtest](https://github.com/neffer77/l33t-interview-code/issues/363#issuecomment-7849638096).
