<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Stockfish under Vitest spike (ADR-0003 Verification Required)

**Status:** concluded 2026-12-18. `stockfish` 19.0.1 (GPL-3.0, installed here only), Vitest 5.0.5 from the repo root,
Node 24.19.0, Windows 11.

## Hypothesis
ADR-0003 (and ADR-0002 Risks) list as unverified: Vitest 5 can run the engine in Node through `NodeTransport`
(`createRequire(import.meta.url)`, the package's Node API `require('stockfish')('lite-single', onLine)`, every
command deferred with `setImmediate`). Also open: the UCI sequence and the score sign the [Int] tests will assert.

## How to run (from this folder)
- `npm install`
- `../../node_modules/.bin/vitest run --root . engine.test.mjs --reporter=verbose --silent=false`
- Negative control: `../../node_modules/.bin/vitest run --root . gotcha/sync-in-online` and `node gotcha/sync-probe.cjs`

## Results
| Check | Result |
|---|---|
| `uci` -> `uciok`, `isready` -> `readyok` | PASS, 7 ms; `id name Stockfish 19 Lite WASM` |
| Start position, `go depth 12` | PASS: `bestmove e2e4`, `score cp 31`, 72 ms |
| Score sign, `4k3/4p3/8/8/8/8/3Q4/4K3`: black to move | `score cp -657` (negative = bad for the side to move) |
| Same position, white to move | `score cp 760` (positive) -> scores are from the side to move's view |
| Mate in 1 (`6k1/5ppp/8/8/8/8/8/R5K1 w`, depth 8) | `bestmove a1a8`, `score mate 1` |
| Whole file under Vitest 5 | 4/4 pass in about 1 s; the run exits (no hang) after `terminate()` in `afterAll` |
| Negative control: commands sent synchronously inside `onLine` after `readyok`, same FEN, `go depth 14`, plain Node | 5/5 `RuntimeError: unreachable`, exit 1 (the 2026-12-10 gotcha reproduces) |
| Same negative control under Vitest | Test FAILS after its 10 s timeout and Vitest reports `Unhandled Rejection: RuntimeError: unreachable`, exit 1 (not a silent pass, not a hang) |
| Same synchronous pattern with `position startpos` + `go depth 10` | did not crash (so the crash depends on the position or depth; the deferral rule must hold always) |

## Conclusion
Vitest 5 runs Stockfish 19.0.1 lite-single in Node through the `NodeTransport` design in ADR-0003; GDD [Int] tests can stay
in Vitest. Scores are side-to-move relative (`cp`, `mate n`). The `setImmediate` deferral rule is required: without it the
wasm crashes on some positions, and Vitest reports that as a failure. Not covered: the browser Worker `error` event on a
crash, tablet timing, the AC 29 latency median.
