<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# chess.js types spike (ADR-0004 Verification Required)

**Status:** concluded 2026-12-18. chess.js 1.4.0 (installed here only, `npm install --save-exact chess.js@1.4.0`),
TypeScript 7.0.2, Vite 8.3.4, Vitest 5.0.5 (from the repo root `node_modules`), Node 24.19.0, Windows 11.

## Hypothesis
ADR-0004 lists as NOT SOURCEABLE / to verify: (1) `tsc --noEmit` resolves `chess.js` types under TS 7
`moduleResolution: bundler` for a package with `main`/`module`/`types` and no `exports`; (2) Vite resolves
the ESM build (`module` field); (3) Vitest 5 imports `chess.js`.

## Package facts (installed `package.json`)
`main: dist/cjs/chess.js`, `module: dist/esm/chess.js`, `types: dist/types/chess.d.ts`, no `exports`, `BSD-2-Clause`.

## How to run (from this folder)
- `npm install` (installs chess.js 1.4.0 here)
- `../../node_modules/.bin/tsc -p tsconfig.json` (the project's compiler options, `types: []`, `skipLibCheck: false`)
- `../../node_modules/.bin/vite build --outDir dist` (empty `vite.config.mjs` so the root config is not used)
- `../../node_modules/.bin/vitest run --root .`

## Results
| Check | Result |
|---|---|
| `tsc` on `src/probe.ts` (uses every chess.js member ADR-0004 lists: `new Chess(fen, { skipValidation })`, `load`, `moves({ square, verbose })`, `move`, `undo`, `inCheck`, `isCheckmate`, `isStalemate`, `setHeader`, `pgn`, `fen`, types `Move`, `Square`) | PASS, exit 0. `--traceResolution`: resolved to `node_modules/chess.js/dist/types/chess.d.ts`, Package ID `chess.js/dist/types/chess.d.ts@1.4.0` |
| Negative control N1: remove the `@ts-expect-error` above `const bad: Square = 42` | FAILS as expected: TS2322 `Type '42' is not assignable to type 'Square'` (types are real, not `any`) |
| Negative control N2: call `g.isStalemated()` | FAILS as expected: TS2551 `Property 'isStalemated' does not exist on type 'Chess'` |
| Vite 8 build of `index.html` -> `src/probe.ts` | PASS: bundle contains chess.js code and no `require(`, so the ESM build was used |
| Vitest 5 `src/probe.test.ts` (`new Chess()`, `move('e4')`, 20 moves) | PASS 1/1 |

A first attempt with `vite build --config false` failed with "Cannot resolve entry module false": Vite 8 reads
`--config false` as a file path. That was the spike's invocation, not chess.js; an empty local config fixed it.

## Conclusion
All three ADR-0004 verification items hold for chess.js 1.4.0 under TS 7.0.2 / Vite 8.3.4 / Vitest 5.0.5.
The first `rules` story still adds `chess.js` 1.4.0 (exact) to the root `package.json`.
