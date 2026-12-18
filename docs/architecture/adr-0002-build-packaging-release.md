# ADR-0002: Build, packaging and release

## Status
Accepted

## Date
2026-12-10

## Last Verified
2026-12-10 (spike `prototypes/stockfish-spike/`, Vite 8.3.4, Chrome 158 headless); 2026-12-18 (spike `prototypes/playwright-config-spike/`: Playwright 1.64.1 types and runs, Decision 6 and the `smoke` script)

## Decision Makers
Project owner; Claude (drafting). Engine validation: `lead-programmer` (2026-12-10: 1 blocking item fixed, `publicDir` in single mode; minor notes folded in). TD-ADR skipped (lean mode). **Amended 2026-12-17** (architecture review 2026-12-17, Conflict 3): Decision 6 and the `test:e2e` / `smoke` scripts now name the Playwright projects and `webServer` entries that build and serve `dist/`; owner chose one `test:e2e` with projects and a second `webServer` for the sub-path check. Nothing new was run, so Last Verified is unchanged. **Amended 2026-12-18** (acceptance gate, spike `prototypes/playwright-config-spike/`): `webServer` array, per-project `baseURL` and `testMatch` confirmed; the `smoke` script as written failed with no `dist/` because Playwright 1.64.1 starts every `webServer` whatever `--project` selects, so owner chose a separate `playwright.smoke.config.ts` without `webServer`.

## Summary
The game ships as a static `dist/` folder built with Vite 8 and `base: './'`; the Stockfish 19 lite-single worker and wasm live in `public/` and are copied unchanged, loaded as a classic Web Worker by URL. `build:single` stays only as an engine-less boot smoke build.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web: Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1 |
| **Domain** | Core (build and packaging) |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH (Vite 8 Rolldown/Oxc, TS 7 native compiler, Vitest 5; all post-cutoff) |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md`, `deprecated-apis.md`, `current-best-practices.md` (`file://` section); `prototypes/stockfish-spike/README.md` and `run-result.json` |
| **Post-Cutoff APIs Used** | `base: './'`, `publicDir`, `import.meta.env.BASE_URL` under Vite 8; no `rolldownOptions` needed by this decision |
| **Verification Required** | See Validation Criteria: tablet timing, Firefox and Safari, real host MIME for `.wasm`, Vitest running the engine in Node, TS 7 worker typing |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | None |
| **Enables** | ADR-0003 (Stockfish packaging and worker protocol) |
| **Blocks** | Any `engine` module code; the first build/CI story |
| **Ordering Note** | ADR-0003 must be written against this ADR's file layout (`public/` names, URL rule) |

## Context

### Problem Statement
The engine (Stockfish 19 lite-single, a 28 KB script plus a 1.8 MB wasm) must run in a Web Worker in a game built with Vite 8. The engine reference does not cover worker or wasm handling under Vite 8, and the project template assumes `publicDir: false` with a single-file build that inlines everything. Both cannot hold: `vite-plugin-singlefile` does not inline `public/`. A decision is needed before any engine code.

### Constraints
- Pinned toolchain: Vite 8.3.4, TS 7.0.2, Vitest 5.0.5, Playwright 1.64.1 (Node `^22.12 || ^24 || >=26`).
- Stockfish lite-single needs no cross-origin isolation (stockfish GDD Core Rule 1, AC 1), so the host must not be required to send COOP/COEP headers.
- Target hosts are plain static hosts, possibly in a sub-folder (itch.io style) and club tablets.
- `.js` and `.wasm` must be served as `text/javascript` and `application/wasm` (engine README).
- A page opened from `file://` cannot load a module script or fetch a local file in Chrome, so a folder build cannot be opened from disk.

### Requirements
- Engine worker loads and answers `uci`/`isready` in dev, in a preview of `dist/`, and from a sub-path static host.
- Engine files must stay byte-identical to the npm package (licence and integrity).
- Engine load time stays far under `engine_load_timeout_ms` (10 000 ms).
- Checks that need the engine run against a served build; checks that do not may use the single-file build.

## Decision

1. **Release form:** `npm run build` produces `dist/`, a static folder deployed as-is. `base: './'` so the folder works from any path.
2. **Engine files:** `stockfish-19-lite-single.js` and `stockfish-19-lite-single.wasm` are copied from `node_modules/stockfish/bin/` into `public/` and are not imported or processed by Vite. They keep their original names and sit next to each other (the engine derives the wasm URL from its own script URL).
3. **Worker creation:** a classic worker created by URL: `new Worker(new URL(import.meta.env.BASE_URL + 'stockfish-19-lite-single.js', document.baseURI))`. No `type: 'module'`, no `?worker`, no `worker.rolldownOptions`.
4. **Config change:** the root `vite.config.ts` changes `publicDir: false` to `publicDir: mode === 'single' ? false : 'public'`. The single-file build must not receive the engine files at all: whether Vite would copy `public/*` into `dist-single/` is not sourced, so the config removes the question. The header comment (lines 1-3) and the `publicDir` comment (lines 11-14) are rewritten to match.
5. **`build:single`:** kept only as an engine-less boot smoke build (`npm run smoke`). No shipped artifact and no engine check uses it. A check asserts `dist-single/` holds only `index.html`. With the engine missing the app must still reach Home with the engine in `failed` (stockfish GDD, load failure).
   This **supersedes** the template convention that "every check opens `dist-single/` from disk" (`vite.config.ts` header, `current-best-practices.md` `file://` section): that holds only for checks that do not need the engine.
6. **Tests that need the engine** run against a served build, not `dist-single/`. **Amended 2026-12-17:** Playwright has three projects, selected by spec filename:

   | Project | Spec filename | Build | Served by |
   |---|---|---|---|
   | `served` | `*.served.spec.ts` | `dist/` | `webServer` 1: `vite preview --port <P1> --strictPort`; project `baseURL` is `http://localhost:<P1>/` |
   | `served-subpath` | `*.subpath.spec.ts` | `dist/` under a prefix (e.g. `/ichess/`) | `webServer` 2: `node tools/serve-subpath.mjs` (`node:http`, no new dependency) on `<P2>`; `baseURL` ends in the prefix and `/` |
   | `boot` | `*.single.spec.ts` | `dist-single/` opened from disk | none |

   Ports and the prefix are set only in `playwright.config.ts`; specs navigate relative to `baseURL` with `./` (a leading `/` leaves the sub-path prefix, spike E2). With a `webServer` array each project sets `use.baseURL` itself (required by Playwright 1.64.1 [S]). **Amended 2026-12-18:** Playwright 1.64.1 starts every `webServer` for any `--project` selection (spike E3; the `Project` type has no `webServer` field [S]), so the boot smoke runs through `playwright.smoke.config.ts`: the main config spread with `webServer: undefined` and only the `boot` project. Both `webServer` entries use `reuseExistingServer: !process.env.CI`. Specs that need the engine, storage (IndexedDB) or Web Locks, including ADR-0005 Validation 1–3, are `*.served.spec.ts`. The existing `tests/integration/boot.spec.ts` is renamed `boot.single.spec.ts` by the first build story. `tools/serve-subpath.mjs` is new code; the spike's `static-server.mjs` is throwaway and must not be imported. The Playwright browser for these checks is pinned in `playwright.config.ts` and noted (the spike used installed Chrome via `channel: 'chrome'`; default headless is `chrome-headless-shell`). Vitest integration tests that run the engine in Node are a separate item (see Validation Criteria). They need their own `include` or a Vitest `projects` entry in the one root config.
7. **Copy step:** `public/stockfish-*` is generated from the pinned npm package by a script (`tools/`), not edited by hand; the pinned version is checked against `package.json` by that script.
8. **Hosting requirements** (stated in the release checklist): serve `.wasm` as `application/wasm`; no COOP/COEP needed; sub-path hosting is supported, but the page URL must end in `/` (or be `.../index.html`), because the worker URL is resolved against `document.baseURI`.
9. **Order of steps:** the copy script runs before `vite build` (`emptyOutDir: true` clears `dist/` each build).
10. **Typing:** under TS 7 (`types: []` by default) `import.meta.env.BASE_URL` needs `"types": ["vite/client"]` in `tsconfig.json`; it is already there (line 7) and must stay. The `engine` wrapper takes the script URL as an injected dependency, so it can be tested in Node, where there is no `document`.

### Architecture Diagram
```
node_modules/stockfish/bin/*-lite-single.{js,wasm}
        | tools/ copy script (version-checked)
        v
   public/  --(vite build, copied verbatim)-->  dist/
                                                 index.html
                                                 assets/index-<hash>.js   (game, Rolldown)
                                                 stockfish-19-lite-single.js   <- Worker(url)
                                                 stockfish-19-lite-single.wasm <- fetched by the worker
build:single -> dist-single/index.html  (no engine; boot smoke only)
```

### Key Interfaces
- Engine script URL rule: `BASE_URL + 'stockfish-19-lite-single.js'` resolved against `document.baseURI`. Only the `engine` module may create this worker (architecture principle 2).
- Build scripts: `build` (dist/), `build:single` (smoke), `preview`, `test:unit` (Vitest), `test:tuning` (Vitest project `tuning`), `test:e2e` (Playwright). **Amended 2026-12-11:** the full script list, with the content and tuning gates, is ADR-0006 §6 as amended by ADR-0008 Decision 5. **Amended 2026-12-17:** `"test:e2e": "npm run build && npm run build:single && playwright test"` and `"smoke": "npm run build:single && playwright test -c playwright.smoke.config.ts --grep @boot"` (amended 2026-12-18; `--project boot` alone still started both servers and failed with no `dist/`, spike E3). `test:e2e` builds both outputs, so it still inherits every gate in `build` and `build:single` (ADR-0006 §6 and ADR-0008 Decision 5 stay correct as written), and the engine copy script runs before `dist/` is served.

### Implementation Guidelines
- Must keep `base: './'` and `publicDir: mode === 'single' ? false : 'public'` in `vite.config.ts`.
- Must run the engine copy script before `vite build`.
- The `engine` wrapper must receive the worker script URL by injection; only the composition root computes it from `BASE_URL`.
- Must copy the engine files byte-for-byte; must never import, bundle, rename or minify them.
- Must never add a COOP/COEP requirement or switch to a multi-threaded Stockfish build without a new ADR.
- Must never run an engine check against `dist-single/`.
- Must not use `build.rollupOptions` / `worker.rollupOptions` (Vite 8: use `rolldownOptions` if ever needed).
- Must serve `dist/` over http for any manual or automated check; never open it with `file://`.
- A spec that needs the engine, storage or Web Locks must never be named `*.single.spec.ts`; the `served` and `served-subpath` projects must never open `dist-single/`.
- Must never hardcode a port or the sub-path prefix in a spec; read `baseURL`.

## Alternatives Considered

### Alternative 1: `public/` + classic Worker by URL (chosen)
- **Description**: as above.
- **Pros**: proven in the spike on dev, preview and a sub-path host with no headers; engine untouched; no Rolldown behaviour to verify; simple.
- **Cons**: engine files are not content-hashed (cache busting needs the filename or host cache rules); two config facts to keep (`publicDir`, URL rule); not usable from `file://`.
- **Rejection Reason**: n/a (chosen).

### Alternative 2: Let Vite bundle the worker (`?worker` or `new Worker(new URL('...', import.meta.url))`)
- **Description**: import the engine script through Vite so it is hashed and emitted.
- **Pros**: hashed filenames; Vite manages the URL.
- **Cons**: not tried in the spike (unverified under Rolldown); `import.meta.url` is undefined in IIFE/UMD output (`breaking-changes.md`), a further constraint on this route; risk that the already-minified engine script or its wasm lookup (derived from the script URL) breaks or the wasm is not emitted beside it; `worker.rolldownOptions` knowledge is thin in the reference.
- **Rejection Reason**: Alternative 1 already has evidence and fewer moving parts. Not tested, so this is a "not needed", not a "does not work". Reopen with a spike if hashed engine filenames become a requirement.

### Alternative 3: Inline the engine into the single-file build (base64 / blob worker)
- **Description**: embed js and wasm into `dist-single/index.html` so one file runs from disk.
- **Pros**: one file, offline, `file://`.
- **Cons**: about 1.8 MB wasm inflates to roughly 2.5 MB of base64 in the HTML, loaded before first paint; blocks parallel download; blob-URL worker changes how the engine finds its wasm (unverified); not tested.
- **Rejection Reason**: owner chose a static `dist/` release; no requirement for a single-file release of the engine build.

## Consequences

### Positive
- Engine loading is evidenced under the pinned Vite, with no host header requirements.
- Single copy rule keeps the engine identical to the npm package.
- The engine-less smoke build keeps a fast boot check.

### Negative
- Engine files are not hashed: a version change relies on the renamed file (`stockfish-19-...`) or host cache settings.
- Folder build cannot be opened from disk; every check that needs the engine needs a local server.
- Two build outputs (`dist/`, `dist-single/`) with different capabilities must stay clearly labelled.

## Risks
- Real hosts may serve `.wasm` with a wrong MIME type. Mitigation: release checklist item; the engine moves to `failed` and only Start game locks (principle 5).
- Slower devices may exceed 10 000 ms load. Mitigation: measure on a club tablet before the Pre-Production gate.
- TS 7 `lib`/`types` for a worker file is not decided (architecture Open Question 8). Mitigation: the worker is a third-party script loaded by URL, so no worker source file is compiled; only the `engine` wrapper is typed (`DOM` lib for `Worker`, `vite/client` types for `import.meta.env`). Verify when the wrapper is written.
- Hosts that serve the game at a URL without a trailing slash break relative resolution. Mitigation: release checklist item.
- A Node engine test may not run under Vitest 5 (not sourced). Mitigation: the wrapper takes the URL by injection; if the engine will not run in Node, the [Int] tests move to Playwright.
- Rolldown may change how `public/` is handled in a later Vite 8 patch. Mitigation: versions are pinned; the e2e engine check runs on every push.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| stockfish-integration.md | Core Rule 1: one engine, one worker, lite-single, no cross-origin isolation | Files in `public/`, classic worker, no headers required (spike) |
| stockfish-integration.md | AC 1: ready within 10 000 ms with no COOP/COEP | ~160 ms measured on dev PC, no headers |
| stockfish-integration.md | Dependencies: worker + wasm packaging under Vite is an ADR | This ADR |
| game-concept.md | Stockfish WASM in MVP; club tablets | Static folder release; tablet timing is an open verification |

## Performance Implications
- **CPU**: engine search runs off the main thread in the worker (depth 14 about 150-190 ms on the dev PC).
- **Memory**: not measured (wasm module plus Stockfish hash); to measure on tablet.
- **Load Time**: 1.85 MB extra transfer, loaded in the background at app start; readyok about 160 ms on desktop.
- **Network**: one extra 28 KB request plus one 1.8 MB wasm request; no headers or backend.

## Migration Plan
1. Change `publicDir` in `vite.config.ts` (mode-dependent) and its comments (`tsconfig.json` already has `vite/client` types).
2. Add the copy script under `tools/` and `public/` (not committed until the script exists, or committed with a version check).
3. Add a Playwright engine check against `vite preview`.
4. Keep `build:single` as it is.
5. (Amended 2026-12-17) Rewrite `test:e2e` and `smoke` as in Key Interfaces; add the three Playwright projects and two `webServer` entries to `playwright.config.ts`, add `playwright.smoke.config.ts` (amended 2026-12-18), and rewrite its header comment (it still says "no dev server and no port").
6. (Amended 2026-12-17) Rename `tests/integration/boot.spec.ts` to `boot.single.spec.ts`; add `tools/serve-subpath.mjs`.

## Validation Criteria
- `dist-single/` contains only `index.html` after `npm run build:single`.
- E2E: against `vite preview` of `dist/` with no COOP/COEP, engine reaches `ready` and answers one `go depth` (spike probe as the first test).
- Same check from a sub-path host.
- Release checklist: `.wasm` MIME verified on the real host.
- Measured on a club tablet: time to `ready` and a depth-14 search.
- Checked on Firefox and Safari (iPadOS).
- A Vitest integration test runs `stockfish-19-lite-single.js` in Node (stockfish GDD [Int]); this is not yet verified.
- TS 7: `tsc --noEmit` passes with the `engine` wrapper.
- (Amended 2026-12-17) With no server running and `dist/` deleted, `npm run test:e2e` builds `dist/`, starts both servers and runs all three projects.
- (Amended 2026-12-17) Break check: delete `dist/stockfish-19-lite-single.wasm` after the build; the `served` engine spec must fail. Restore and confirm it passes.
- (Amended 2026-12-17, resolved 2026-12-18) Playwright 1.64.1 `webServer` array and per-project `baseURL` / `testMatch` behaviour, not covered by `docs/engine-reference/web/`: confirmed by `prototypes/playwright-config-spike/` (installed types [S] and runs E1, E2, E5). The first e2e story still runs the real config once.
- (Amended 2026-12-18) On a checkout with no `dist/`, `npm run smoke` passes and starts no web server (spike E4).

## Related
- `prototypes/stockfish-spike/README.md` (evidence; throwaway code, never imported)
- `docs/architecture/architecture.md` (Technology Decisions, Required ADRs #2, Open Questions 1, 8)
- `design/gdd/stockfish-integration.md`
- ADR-0003 (Stockfish packaging, worker protocol, GPL-3.0): to be written against this ADR
