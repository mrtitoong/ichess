<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# i18n key typing spike (ADR-0007 Verification Required 1-3)

**Status:** concluded 2026-12-18. TypeScript 7.0.2, Vite 8.3.4 (repo root `node_modules`), Node 24.19.0 (ICU 78.3),
Chrome 159.0.8154.108 (found by `.claude/scripts/page-shot.sh --which`), Windows 11.

## Hypothesis
ADR-0007 lists as unverified: (1) a generated union of a few hundred keys plus template-literal family keys type-checks
in reasonable time under TS 7 (Validation 8: under 10 s for 500 keys); (2) the `import.meta.env.DEV` branch is absent from
`dist/` after `vite build` 8.3.4; (3) `new Intl.PluralRules('vi').select(n)` gives `other`.

## How to run (from this folder; `T=../../node_modules/.bin/tsc`)
- `node gen.mjs 500` writes `src/keys.generated.ts` (git-ignored) in the ADR-0007 §4 shape: N keys (every fifth with
  `{ k, n }`), `replay.progress`, `game.start`, and `result.reason.<ResultReason>` for the 11 reasons of ADR-0004.
- `$T -p tsconfig.json` checks `src/ok.ts`; `$T -p src/neg/tsconfig.<case>.json` checks one negative case.
- `cd web && ../../../node_modules/.bin/vite build --outDir dist` then `node check-dist.mjs web/dist`;
  negative control: `vite build -c vite.dev-forced.config.mjs --outDir dist-forced`.
- `SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node plural-chrome.mjs` (from the repo root).

## Results
| # | Check | Result |
|---|---|---|
| 1 | `src/ok.ts`: no-param key, param key, family over `ResultReason`, mixed | PASS. Wall time 0.64 s at 513 keys, 0.52 s at 2013, 0.54 s at 5013 (`Check time` 0.004 / 0.011 / 0.038 s) |
| 1-neg | `t('game.stat')` (unknown key, AC 12) | FAILS: TS2554 "Expected 2 arguments, but got 1" at the call (message is about arguments, as ADR-0007 says) |
| 1-neg | `t('replay.progress')` (missing parameter, AC 15) | FAILS: TS2554 |
| 1-neg | `t('replay.progress', { k: 2 })` (wrong set, AC 15) | FAILS: TS2741 "Property 'n' is missing" |
| 1-neg | `t('game.start', { k: 1 })` (extra parameter) | FAILS: TS2554 "Expected 1 arguments, but got 2" |
| 1-neg | family over `ResultReason \| 'flag-fall'` (member without a key, AC 14) | FAILS: TS2554 |
| 1-neg | family over `string` | FAILS: TS2554 |
| 2 | Production `vite build` of `onMissing = import.meta.env.DEV ? marker : () => ''` | PASS: `check-dist` finds no `⟦` and no `\u27e6` |
| 2-neg | Same build with `define: { 'import.meta.env.DEV': 'true' }` | `check-dist` FAILS (exit 1); the minifier emitted the raw character `⟦`, not the escape |
| 3 | `Intl.PluralRules('vi')` for 0, 1, 2, 5, 21, 1.5 | `other` for all; `pluralCategories` = `["other"]` in Node 24 and Chrome 159 |

An early run reported a TS2554 in `ok.ts`: the spike called `t('home.k1')`, a key the generator puts under `runner.`; with
an existing key (`home.k8`) it passes. That was test data, not the design.
`vite build --mode development` did not turn on `DEV` in a build, and Vite's CLI has no `--define`; the forced config is the
negative control that ran.

## Conclusion
Items 1-3 hold on this machine. Type-checking cost is far below the 10 s budget even at 5000 keys. Not covered: club
tablets for item 3 (Safari on iPadOS, Android Chrome).
