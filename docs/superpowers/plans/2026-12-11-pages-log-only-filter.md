# Keep the Build Log out of the Pages queue

[Issue #211](https://github.com/neffer77/l33t-interview-code/issues/211): a root Build Log-only merge currently runs the full serialized Pages deployment against unchanged game code, delaying the next actual game push.

Use a literal root `BUILD_LOG.md` entry in the Pages push trigger's `paths-ignore`. As [GitHub documents](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#example-excluding-paths), one nonignored changed file is sufficient to run the workflow. The branch filter, manual workflow dispatch, separate PR validation, non-canceling concurrency, deployment, and exact fresh-edge acceptance are unchanged.

Locally parse the YAML and verify that deleting the one new trigger field reproduces the original workflow exactly. On that parsed configuration, test a root log-only push, mixed runtime plus log push, runtime-only push, same-named nested docs, and a workflow change. After this lands, validate a real log-only merge such as #214: confirm the commit's only changed path, no Pages push run after GitHub processes it, and no lost game or manual verification. The missing log-only run is the expected result, not a green substitute for Pages.
