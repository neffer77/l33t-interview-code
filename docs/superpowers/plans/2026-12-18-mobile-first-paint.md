# Cold mobile boot without a legacy layout flash

The public document initially renders the shared legacy markup. The responsive phone shell then reparents that same Code/City UI, so editing or grading on the phone uses the same game, but showing the earlier chrome is misleading. Treat startup as a distinct, brief state: on phones, paint a minimal loading surface from the document and unmask the mobile shell only when its first layout can render. Do not hold startup for the Python judge, map, icons or rewards. Keep desktop and responsive reframe behavior unchanged.

- Block the packaged runtime to reproduce legacy branding in the initial frame; also hold the mobile component library after its request starts.
- Use critical document CSS and check the existing first mobile shell and its layout; let late loads recover. A broken/slow shell gets an accessible reload control, not the old layout.
- Test the delayed stages through the packaged site, a failed module and recovery, real mobile tabs and draft retention, and desktop behavior. Capture actual pre/post screenshots and run the same check against the deployed site. Save state, challenge, payouts and the two code modes are not changed.
