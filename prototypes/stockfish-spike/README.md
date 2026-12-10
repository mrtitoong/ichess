<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Spike report — Stockfish 19 lite-single in a Web Worker under Vite 8

**Date:** 2026-12-10 · **Status:** concluded — PASS · **Feeds:** ADR 2 (build/packaging/release), ADR 3 (Stockfish packaging + worker protocol)
**Throwaway:** yes. Nothing here is production code; do not import from `src/`.

## Hypothesis

Does `stockfish` 19.0.1 `lite-single` run in a plain Web Worker in a Vite 8.3.4
project with `base: './'` and the engine files in `public/`, served **without**
COOP/COEP headers, in all three of: `vite` dev, `vite preview` of `dist/`, and a
plain static host serving `dist/` from a sub-path?

## Setup (as run)

| Item | Value |
|---|---|
| Packages | `vite` 8.3.4, `stockfish` 19.0.1 (own `package.json` here, exact pins) |
| Engine files | `node_modules/stockfish/bin/stockfish-19-lite-single.js` (28 230 B) + `.wasm` (1 845 971 B), copied verbatim to `public/` |
| Worker creation | `new Worker(new URL(import.meta.env.BASE_URL + 'stockfish-19-lite-single.js', document.baseURI))` (classic worker, no `type: 'module'`) |
| How the wasm is found | The engine script derives it from its own URL (`.js` → `.wasm`, see the engine source and README line 91); no `locateFile` config needed |
| Probe | `uci`, `isready` → time to `readyok`; then `position startpos moves e2e4 e7e5 g1f3 b8c6 f1c4 c6d4`, `go depth 14` |
| Browser | Installed Google Chrome 158.0.8127.108, headless via Playwright 1.64.1 (`channel: 'chrome'`; Playwright's own Chromium build 1248 is not downloaded on this machine) |
| Machine | dev PC (Windows 11), not the club tablet |

Targets:
- `dev`: `vite --port 5181`
- `preview`: `vite build` then `vite preview --port 5182`
- `static-subpath`: `static-server.mjs` serves `dist/` at `/games/ichess/` with plain MIME types and no extra headers (an itch.io-like sub-folder host)

## Findings (second run, `run-result.json`)

| Target | COOP/COEP sent | `crossOriginIsolated` | `.js` type | `.wasm` type | readyok | depth 14 search | bestmove | Console errors |
|---|---|---|---|---|---|---|---|---|
| dev | none | false | text/javascript | application/wasm | 157 ms | 194 ms | f3d4 | none |
| preview | none | false | text/javascript | application/wasm | 167 ms | 168 ms | f3d4 | none |
| static-subpath | none | false | text/javascript | application/wasm | 161 ms | 156 ms | f3d4 | none |

- All three targets reached the same depth-14 result, `score cp 119`, `nodes 92645`, PV `f3d4 e5d4 e1g1 …`, so in this probe the search was the same on every target.
- The first run gave the same numbers within ±40 ms. Its only console error was a 404 for the favicon: adding `<link rel="icon" href="data:,">` removed it.
- Screenshots: `production/qa/evidence/2026-12-10-stockfish-spike-{dev,preview,static-subpath}.png`

## What this proves

1. The lite-single engine needs **no** cross-origin isolation under Vite 8. This matches the GDD (Core Rule 1, AC 1).
2. With `base: './'`, the `public/` engine files are copied untouched into `dist/` root and load correctly from a sub-path host.
3. Vite 8 dev and preview serve `.wasm` as `application/wasm` without any configuration.
4. The 10 000 ms `engine_load_timeout_ms` has a large margin on a desktop (~160 ms to `readyok`).

## What this does NOT prove (open for the ADRs)

- **Club tablet / slower devices:** the timings are desktop only. The GDD's play/analysis time caps still need a check on the target hardware.
- **Other browsers:** only Chrome was tested, not Firefox, Safari or iPadOS Safari.
- **Real static hosts** (itch.io, GitHub Pages, etc.) and the MIME types they send for `.wasm` were not tested. The engine README says `application/wasm` is required. The local server here sent it explicitly.
- **Bundling the worker through Vite** (`new Worker(new URL('…', import.meta.url))` / `?worker`) was not tried. The `public/` route avoids Rolldown touching the engine file, which is what the architecture chose.
- **TS 7 typing of the worker** and the wrapper protocol (owner queue, cancel, crash restart) are out of scope here.
- **`build:single`**: as planned, it has no engine. `vite-plugin-singlefile` does not inline `public/`.
- **GPL-3.0 obligations**: no legal finding here (stockfish OQ 7).
- **Vitest in Node** running the engine (GDD [Int] tests) was not tested in this spike.

## Addendum 2026-12-10 — engine in Node (for ADR 3 test strategy)

Probe: `node node-probe.cjs <abs path to node_modules/stockfish>` (Node 24.19.0), using the package's Node API `require("stockfish")("lite-single", onLine)` + `processCommand`.

- `readyok` after ~240-290 ms; `position fen 4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1`, `go depth 14` gives `score cp -733` (side to move, so White POV +733, matching stockfish GDD AC 13), `bestmove e8f7`.
- **Gotcha:** sending commands synchronously **inside** the `onLine` callback (right after `readyok`) crashed the wasm with `RuntimeError: unreachable`. The same commands deferred with `setImmediate` ran normally. In the browser, Worker messages are already asynchronous, so this applies to a Node transport only. A Node test transport must defer every command out of the callback.
- Not tested: Vitest 5 itself running this (the probe is plain Node).

## Files

`package.json`, `vite.config.ts`, `index.html`, `main.ts` (probe page) · `static-server.mjs` (sub-path host) · `run-spike.mjs` (Playwright driver, prints JSON) · `node-probe.cjs` (Node API probe) · `run-result.json` (raw output of the run above) · `public/` (engine files)

## How to run

Re-run: `npm install`, `mkdir -p public && cp node_modules/stockfish/bin/stockfish-19-lite-single.{js,wasm} public/` (the engine files are not committed), `npm run build`, start the three servers, then
`node run-spike.mjs dev=http://localhost:5181/ preview=http://localhost:5182/ static-subpath=http://localhost:5183/games/ichess/`
