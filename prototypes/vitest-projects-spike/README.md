<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Vitest projects and JSON import spike (ADR-0006 Verification Required 1-4)

**Status:** concluded 2026-12-18. Vitest 5.0.5, Vite 8.3.4, TypeScript 7.0.2 (repo root `node_modules`), Node 24.19.0
(OpenSSL 3.5.7), Windows 11.

## Hypothesis
ADR-0006 lists as unverified: (1) a static JSON import compiles under TS 7 with `resolveJsonModule` and bundles under
Vite 8.3.4; (2) `sha256` is in `crypto.getHashes()`; (3) `vitest run --project content` selects the project and a failure
exits non-zero; (4) inline `test.projects` entries in `vite.config.ts` keep the root `mode` / `base` / plugin settings.

## How to run (from this folder; `V=../../node_modules/.bin`)
`$V/tsc -p tsconfig.json` · `$V/vite build` · `$V/vitest run --project content` (add `SPIKE_FAIL=1` to make the content
test fail) · `$V/vitest run --project contnet` (typo) · `$V/vitest run --mode single --project content --project content-ext`
· control without projects: `$V/vitest run -c vite.noprojects.config.ts`

## Results
| # | Check | Result |
|---|---|---|
| 1a | `tsc` on `src/main.ts` importing `../data/lesson.json` | PASS, exit 0 |
| 1b | Negative control: assign `lesson.version` to a `string` | FAILS as expected: TS2322 `Type 'number' is not assignable to type 'string'` (JSON is typed, not `any`) |
| 1c | `vite build` | PASS; the JSON's marker string is in `dist/assets/index-*.js` |
| 2 | `crypto.getHashes().includes('sha256')` | `true`; `sha256('ichess-fixture\n')` = `5a7a2ccc563cfd2345ce3d1b5c335887fd62c2b9362c78c63aa0267acb149d2c` (this machine; CI not run) |
| 3a | `--project content`, passing | runs only the content file; exit 0 |
| 3b | `--project content` with the test failing | exit 1 |
| 3c | `--project unit` while the content test would fail | exit 0 (content not run) |
| 3d | `--project contnet` (typo) | Startup Error "No projects were found ... The filter matched no projects", exit 1 (a typo cannot pass silently) |
| 4 | Inline projects with and without `extends: true`; `--mode single` | `define` reaches both (`root-define:test`, `root-define:single`); `MODE` follows `--mode` in both. `BASE_URL` is `/` in both **and also in the control config without projects**, so Vitest sets `/` for tests whatever `base` says; this is not a projects inheritance gap |

## Conclusion
Items 1-4 hold. Inline projects without `extends` already see the root `define` and `mode`; `extends: true` changed nothing
observable here (plugins were not tested; the spike has none). Code that needs the real `base` (ADR-0002 URL rule,
ADR-0010 audio URLs) cannot read it from `import.meta.env.BASE_URL` in a unit test: it must be injected, as those ADRs
already do. Not covered: CI (item 2 there), bundle size of real content (item 5).
