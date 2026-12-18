<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Playwright config spike (ADR-0002 acceptance gate)

**Status:** concluded 2026-12-18. Playwright 1.64.1 (`npx playwright --version`), Chrome found by
`.claude/scripts/page-shot.sh --which` (Playwright's own browser is not installed), Node 24.19.0, Windows 11.

## Question
ADR-0002 Validation (amended 2026-12-17) marks as NOT SOURCEABLE, and gates acceptance on:
Playwright 1.64.1 `webServer` array, per-project `baseURL` and `testMatch`. This spike reproduces
Decision 6's shape: two `webServer` entries (`vite preview` on P1, a `node:http` sub-path server on
P2 with prefix `/ichess/`) and three projects chosen by filename (`*.served.spec.ts`,
`*.subpath.spec.ts`, `*.single.spec.ts`).

## Sourced from the installed package [S]
`node_modules/playwright/types/test.d.ts` (1.64.1), read 2026-12-18:
- `webServer?: TestConfigWebServer | TestConfigWebServer[]`. "If `webServer` is specified as an
  array, you must explicitly configure the `baseURL` (even if it only has one entry)."
- `testMatch` is matched "against the absolute file path"; strings are globs.
- `baseURL` `http://localhost:3000/foo/` + `./bar.html` -> `/foo/bar.html`; a leading `/` resolves
  from the origin.
- The `Project` type has no `webServer` field, and `playwright test --help` has no option to skip
  web servers (`--no-deps` is for project dependencies only).

## Runs
Run from the repo root: `CI=1 SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" npx playwright test -c prototypes/playwright-config-spike/playwright.config.ts`

| # | What | Result |
|---|---|---|
| E1 | `--list` | PASS: each project lists only its own files (served 1, served-subpath 2, boot 1) |
| E2 | Full run, `CI=1` (no reuse), `DEBUG=pw:webserver` | PASS 4/4: both servers started and polled to 200; `baseURL` per project = `http://localhost:4801/`, `http://localhost:4802/ichess/`, `undefined` for boot; `goto('./')` stays under `/ichess/` and a relative `./app.js` loads there; `goto('/')` leaves the prefix (404) |
| E3 | `--project boot --grep @boot` with `site/dist/` missing (what ADR-0002's `smoke` does: it does not build `dist/`) | **FAIL**: every `webServer` still starts whatever `--project` selects; `vite preview` exits "The directory "dist" does not exist", and the run fails "Process from config.webServer was not able to start" |
| E4 | `playwright.smoke.config.ts` = main config spread with `webServer: undefined`, boot project only; `dist/` missing | PASS: no web server started, boot test passes |
| E5 | Break check: remove `site/dist/app.js`, run `--project served`; restore | FAIL as expected ("loading" instead of "app.js ran at /"), then PASS after restore |

## Conclusion
- Confirmed: `webServer` array, per-project `use.baseURL`, per-project `testMatch` by filename regex,
  relative navigation under a sub-path prefix (specs must use `./`, never `/`).
- Refuted: ADR-0002's `smoke` script as written (`npm run build:single && playwright test --project boot --grep @boot`)
  fails on a checkout with no `dist/`, because 1.64.1 starts all web servers for any project
  selection. A separate smoke config without `webServer` fixes it (E4) with no new dependency.

## Files
- `playwright.config.ts`, `playwright.smoke.config.ts`: the two configs.
- `serve-subpath.mjs`: throwaway sub-path server (ADR-0002 says `tools/serve-subpath.mjs` is new code; do not import this one).
- `site/dist/`, `single/`: stand-in build outputs. `tests/`: one spec per project.
