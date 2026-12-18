<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Tuning gate spike (ADR-0008 Verification Required 1-3)

**Status:** concluded 2026-12-18. Vitest 5.0.5, Vite 8.3.4, TypeScript 7.0.2 (repo root `node_modules`), npm with
`script-shell` unset (scripts ran in `C:\WINDOWS\system32\cmd.exe`, shown by `npm run which-shell`), Node 24.19.0, Windows 11.

## Hypothesis
ADR-0008 lists as unverified: (1) the third Vitest project `tuning` runs alone and together with `unit` and `content`
from npm scripts on Windows `cmd`; (2) a bad value in `tuning.json` fails the build before any `dist/` is written, and
passes again when restored; (3) `const tuning: TuningConfig = tuningJson` compiles under the real `tsconfig.json`,
including the `levels` array and `readonly` fields (measured before only with a flat scratch config).

## How to run (from this folder)
`npm run test:tuning` · `npm run test:all` · `npm run build` (= `vitest run --project tuning && tsc --noEmit && vite build`)
· `../../node_modules/.bin/tsc -p tsconfig.json` · `../../node_modules/.bin/tsc -p neg/tsconfig.json` (readonly control)

## Results
| # | Check | Result |
|---|---|---|
| 1a | `npm run test:tuning` | runs only `tests/tuning/`, exit 0 |
| 1b | `npm run test:all` (`--project unit --project content --project tuning`) | 3 files, 3 passed, exit 0 |
| 2a | `npm run build` with good data | exit 0, `dist/` written |
| 2b | `storage.lock_wait_ms` = 6000 (>= `open_timeout_ms` 5000), `dist/` removed first | the `tuning` project fails with `lock-lt-open`, exit 1, **no `dist/` written** |
| 2c | restored | exit 0, `dist/` written |
| 3 | `tsc` on `src/main.ts` (`readonly` sections, `readonly EngineLevel[]`, project compiler options) | exit 0 |
| 3-neg | a missing key, a string for a number, a level entry missing `depth` | each fails with TS2322 at the assignment |
| 3-neg | writing `t.engine.levels[0] = ...` | fails TS2542 (readonly array) |
| 3-note | an **extra** key in the JSON | `tsc` passes (no excess-property check on a non-literal); ADR-0008 leaves unknown keys to `validateTuning`, which must keep that check |

## Conclusion
Items 1-3 hold. The build gate stops before Vite writes anything. `tsc` covers missing keys and wrong types; unknown keys
are caught only by the validator, as ADR-0008 Decision 4 already requires.
