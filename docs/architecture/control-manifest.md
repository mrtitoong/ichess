# Control Manifest

> **Engine**: Web — Vite 8.3.4, TypeScript 7.0.2 (Vitest 5.0.5, Playwright 1.64.1)
> **Last Updated**: 2026-12-18
> **Manifest Version**: 2026-12-18
> **ADRs Covered**: ADR-0001, ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0006, ADR-0007, ADR-0008, ADR-0009, ADR-0010, ADR-0011, ADR-0012
> **Status**: Active — regenerate with `/create-control-manifest update` when ADRs change

`Manifest Version` is the date this manifest was generated. Stories embed it when
they are written, and `/story-readiness` compares a story's version with this one
to find stories written against old rules. It always equals `Last Updated`: the
same date, for different readers.

This manifest is a programmer's quick reference taken from the Accepted ADRs, the
technical preferences and the engine reference docs. For the reason behind a rule,
read its ADR. Where an ADR leaves a fact NOT SOURCEABLE, the rule says so.

---

## Foundation Layer Rules

*Applies to: layers and event bus, build and packaging, engine (Stockfish), rules (chess.js), storage, i18n, tuning data*

### Required Patterns

**Layers, imports, bus, composition root**
- **Expose each module's public API from `src/<layer>/<module>/index.ts`; import another module only through that file** — source: ADR-0001 §1
- **A module may import only: its own files; the `index.ts` of a lower-layer module; `foundation/events` and `foundation/shared-types` from any layer; a same-layer module along an allowed edge.** Allowed edges: engine→rules; storage→i18n; ai-opponent→mistake-detection; ai-opponent→consequence-replay; lesson-runner→consequence-replay; post-game→consequence-replay; post-game→mastery; mistake-log→mastery. Adding an edge means amending ADR-0001; the edge list stays a DAG — source: ADR-0001 §2
- **Keep `shared-types` to types and constants, importing nothing** — source: ADR-0001 §1
- **Import `chess.js` only from `foundation/rules`; load `stockfish` only from `foundation/engine`** — source: ADR-0001 §2, ADR-0003
- **A specifier that resolves outside `src/` must resolve into `data/` and end in `.json`; import it only from `src/app/**` or a `generated/` folder (`src/<layer>/<module>/generated/`)** — source: ADR-0001 §2
- **Keep the allowed-edge and `generated/` constants in `tests/unit/architecture/layers.test.ts` identical to ADR-0001 §2; the test scans with regex, not an AST (TypeScript 7 has no JS compiler API)** — source: ADR-0001 §3
- **Type-check tests and tools with `tsconfig.node.json` (`include: ["tests","tools","src"]`, `types: ["vite/client","node"]`) via `tsc --noEmit -p tsconfig.node.json` right after `tsc --noEmit`, in both `build` and `build:single`; pin `@types/node` exactly at 24.19.4** — source: ADR-0001 §3
- **Make the event bus synchronous: `emit` returns after every listener ran, in registration order; nested emits are delivered at once (depth-first); depth above `maxDepth` (default 16) is logged and dropped; each listener runs in its own try/catch; `emit` never throws** — source: ADR-0001 §4
- **Define every event payload once in `shared-types` `EventMap` with flat keys and deeply read-only fields; create one bus in `app` and inject it** — source: ADR-0001 §4
- **A module that queues its own events states their order in its own ADR and calls `bus.emit` once per queued event** — source: ADR-0001 §4
- **Create every module instance only in `src/app/main.ts` (the only entry module); each module exports `createX(deps)`; no I/O at construction; I/O starts only from explicit calls `app` makes in the init order** — source: ADR-0001 §5
- **Let only Home change the screen or the URL; other modules ask by event or return value** — source: ADR-0001 §5

**Build and packaging**
- **Set `base: './'` and `publicDir: mode === 'single' ? false : 'public'` in `vite.config.ts`** — source: ADR-0002 Decision 1, 4
- **Copy `stockfish-19-lite-single.{js,wasm}` byte-for-byte from `node_modules/stockfish/bin/` into `public/` with a `tools/` script that checks the version against `package.json`, and run it before `vite build`; keep the original names, side by side** — source: ADR-0002 Decision 2, 7, 9
- **Create the engine worker as a classic worker by URL: `new Worker(new URL(import.meta.env.BASE_URL + 'stockfish-19-lite-single.js', document.baseURI))`; only the composition root computes the URL and injects it into the `engine` wrapper** — source: ADR-0002 Decision 3, 10
- **Keep `"types": ["vite/client"]` in `tsconfig.json`** (TypeScript 7 defaults `types` to `[]`) — source: ADR-0002 Decision 10
- **Run Playwright as three projects chosen by spec file name: `*.served.spec.ts` (`dist/` via `vite preview`), `*.subpath.spec.ts` (`dist/` under a prefix via `tools/serve-subpath.mjs`), `*.single.spec.ts` (`dist-single/` from disk, boot smoke only); set ports and the prefix only in `playwright.config.ts`; specs navigate with `./` relative to `baseURL`** — source: ADR-0002 Decision 6
- **Run the boot smoke through `playwright.smoke.config.ts` (the main config with `webServer: undefined` and only the `boot` project); set `reuseExistingServer: !process.env.CI` on both `webServer` entries** — source: ADR-0002 Decision 6
- **Name any spec that needs the engine, IndexedDB or Web Locks `*.served.spec.ts`** — source: ADR-0002 Decision 6
- **Host `dist/` with `.wasm` served as `application/wasm`; the page URL must end in `/` or `.../index.html` (the worker URL resolves against `document.baseURI`)** — source: ADR-0002 Decision 8

**Engine (Stockfish)**
- **Pin `stockfish` exactly at 19.0.1 and ship only `stockfish-19-lite-single.{js,wasm}`; an upgrade reruns every GDD [Int] criterion** — source: ADR-0003 §1
- **Build `EngineCore` on injected `EngineTransport`/`TransportFactory`, a clock, `rules`, and `deps.tuning` (section `engine`: constants and `levels`); read every limit and the level table from there** — source: ADR-0003 §2, §3
- **Return every outcome as an `EngineResult` (never a promise rejection for an expected outcome) and resolve every request exactly once; drop late lines for a cancelled id** — source: ADR-0003 §4, §7
- **Use one FIFO queue shared by all owners and one search at a time; a new request from an owner removes that owner's queued request or sends `stop` and enters `stopping` (the old request resolves `cancelled` at once); a cancel stop's `bestmove` is dropped, a cap stop's belongs to the current request** — source: ADR-0003 §5
- **Validate each request before queueing (`invalid-fen`, `no-move`, `unknown-level` resolve without touching the worker)** — source: ADR-0003 §5
- **Send `ucinewgame` before every request; run engine Skill 20 always; weaken play only in the injected-`rng` layer** — source: ADR-0003 §6, Implementation Guidelines
- **Return scores from White's point of view (the engine reports relative to the side to move — spike 2026-12-18)** — source: ADR-0003 §2, Engine Compatibility
- **Re-validate every returned move with `rules`, truncate a PV at its first illegal move, and replace an illegal pick with the next valid candidate in the same list (never a new search)** — source: ADR-0003 §6
- **Start loading at app start; a load error, crash or `engine_load_timeout_ms` in `loading` goes to `failed` (never restart from `loading`); restart on a crash while searching, stopping or ready only while `engine_restart_max` allows (per page load)** — source: ADR-0003 §7
- **In the Node transport, `createRequire(import.meta.url)` to load `stockfish`, defer every `send` out of the engine callback (`setImmediate`), call `terminate()` in teardown, and never use fake timers around it** — source: ADR-0003 §3, Implementation Guidelines
- **Keep Stockfish specifics (UCI, option names, score quirks) inside `engine`; the engine stays replaceable behind `Engine` + `EngineTransport`** — source: ADR-0003 §8
- **Release outside club-internal use only after the owner records the GPL-3.0 licence decision (amendment or new ADR)** — source: ADR-0003 §8

**Rules (chess.js wrapper)**
- **Pin `chess.js` exactly at 1.4.0 and use it only for legal moves, applying a move, `inCheck`, `isCheckmate`, `isStalemate`, FEN text, SAN and PGN text** — source: ADR-0004 §1
- **Keep game state in the wrapper (start FEN, draw mode, applied UCI moves with flags, position stack, repetition counter, half-move clock, status, result)**; compute draws there; the repetition key is placement + side + castling + en-passant square only when a legal en-passant capture exists (FIDE 9.2) — source: ADR-0004 §2, §4
- **Run the wrapper's † checks (FEN and move validation, in GDD order) before any library call that accepts input, including the counter regex before the library** — source: ADR-0004 §3
- **Accept a move only on an exact `lan` match against `moves({ verbose: true })`, and record the library's canonical `lan`** — source: ADR-0004 §3
- **Return GDD reject codes through `R<T>`; catch every library exception (log unexplained ones; map to `move-illegal` or `fen-bad-placement`)** — source: ADR-0004 §3
- **In `free-move` mode, use wrapper state only for SAN, history, undo and copy; PGN and engine export return `export-not-standard`** — source: ADR-0004 §5
- **Unit-test every † check and draw rule; an upgrade of chess.js reruns them** — source: ADR-0004 Implementation Guidelines

**Storage**
- **Let only `storage` touch `indexedDB`, `navigator.locks` or `navigator.storage`** — source: ADR-0005 Implementation Guidelines
- **Use database `ichess` version 1, one object store `records` (key path `id` = `` `${ns}/${key}` ``), one index `by-ns`; never raise the database version in the MVP; evolve schemas through the envelope `v`** — source: ADR-0005 §1
- **Store `{ id, ns, json }` with `json = JSON.stringify({ v, writtenAt, data })`** — source: ADR-0005 §1
- **Make each `put`/`remove` one `readwrite` transaction with one request and `durability: 'strict'`; resolve on `complete`; map `QuotaExceededError` (read from `transaction.error` on both `error` and `abort`) to `failed('quota')`, other errors to `failed('io')`; wrap `db.transaction()` for a synchronous throw** — source: ADR-0005 §2
- **Guard the primary tab with `navigator.locks.request('ichess-primary-tab', { signal }, cb)`, a bounded wait of `lock_wait_ms` (less than `open_timeout_ms`), the callback returning a never-resolving promise; if `navigator.locks` is missing or throws `SecurityError`, open `ready` with `meta` `tabGuard: 'off'`** — source: ADR-0005 §3
- **Never let `open()` reject; every failure becomes a `StorageStatus`** — source: ADR-0005 Implementation Guidelines
- **Call `navigator.storage.persist()` once on the main thread after a primary-tab open; do not use `estimate()` for logic** — source: ADR-0005 §4
- **Feature-test every API absent in some contexts (`navigator.locks`, `navigator.storage?.persist`, `crypto.randomUUID`)** — source: ADR-0005 Implementation Guidelines
- **Keep identity constants (lock, database and store names, `durability`) in `src/foundation/storage/constants.ts`; take `open_timeout_ms` and `lock_wait_ms` from `deps.tuning` (section `storage`)** — source: ADR-0005 Implementation Guidelines
- **Build ids with an `IdSource` made by `app` (`crypto.randomUUID()` when present, else a v4 id from `crypto.getRandomValues`) and inject it into `ai-opponent` and `mistake-log`** — source: ADR-0005 §6
- **Build `storage` on a `StorageBackend` interface; unit tests use an in-memory fake, real browser behaviour only in Playwright** — source: ADR-0005 §7

**i18n**
- **Show only text from `t` or `tData`; set it with `textContent` (or framework text binding)** — source: ADR-0007 Implementation Guidelines
- **Call `t` with a literal key or a template literal over a closed union type; give `tData` only keys read from validated lesson or catalogue data; data-key strings take no `{param}`** — source: ADR-0007 §4
- **Look a key up in the current language, then `vi`, then missing: production returns `''` and logs once per key per session; dev returns `⟦key⟧`** — source: ADR-0007 §3
- **Inject the dev marker from `app` (`onMissing: import.meta.env.DEV ? devMarker : undefined`, marker in `src/app/i18n-dev-marker.ts`); the i18n module never reads `import.meta.env`** — source: ADR-0007 §1
- **Write string files as `data/i18n/<lang>/<prefix>.json` (flat full keys, one prefix per file) and `data/i18n/<lang>/lesson/<lessonId>.json`; `prefixes.json` is an array; a plural value is an object with `other` required and the count parameter named `count`; `{{` and `}}` escape braces** — source: ADR-0007 §2, §3
- **Parse templates with the one shared tokenizer `src/foundation/i18n/template.js` in both runtime and build checks** — source: ADR-0007 §3, Implementation Guidelines
- **End `build` with `node tools/i18n/check-dist.mjs dist` and `build:single` with `... dist-single`** — source: ADR-0007 §6, §7

**Tuning data**
- **Keep every GDD-listed tuning value in `data/tuning/tuning.json` (one section per module, snake_case keys); hand each module its section as `deps.tuning`** — source: ADR-0008 §2, Implementation Guidelines
- **Assign the JSON in `src/app/main.ts` as `const tuning: TuningConfig = tuningJson;`, a typed assignment** — source: ADR-0008 §3
- **Build unit-test input with `makeTuning(overrides?)` from `tests/fixtures/tuning.ts`** — source: ADR-0008 §3
- **Add a `LIMITS` entry or a `CONSTRAINTS` item in the same change as a new tuning key; change a range or constraint only together with its GDD passage** — source: ADR-0008 §4, Implementation Guidelines
- **Run the Vitest `tuning` project before `vite build` in `build` and `build:single`** — source: ADR-0008 §5

### Forbidden Approaches
- **Never import an upper layer, a deep path, or a same-layer module that is not an allowed edge** — layers are checked by test — source: ADR-0001 §2, §3
- **Never keep module-level mutable state, a global bus, or create a module instance outside `src/app/`** — source: ADR-0001 §5
- **Never emit an event that is not in `EventMap`; listeners never throw on purpose or mutate payloads** — source: ADR-0001 Implementation Guidelines
- **Never use an asynchronous bus, DOM `EventTarget`/`CustomEvent`, breadth-first nested emits, a "bus only" rule between Feature modules, or dependency-cruiser/ESLint for import rules** — rejected for ordering, typing and dependency reasons — source: ADR-0001 Alternatives 1-5
- **Never let Vite bundle the worker (`?worker`, `new Worker(new URL(..., import.meta.url))`) or inline the engine in the single-file build** — unverified under Rolldown / inflates the HTML — source: ADR-0002 Alternatives 2, 3
- **Never rename, import, bundle or minify the engine files; never use `build.rollupOptions` / `worker.rollupOptions`** — source: ADR-0002 Implementation Guidelines
- **Never add a COOP/COEP requirement or a multi-threaded Stockfish build without a new ADR** — source: ADR-0002 Implementation Guidelines
- **Never run an engine check against `dist-single/`, never open `dist/` with `file://`, and never name an engine/storage/Locks spec `*.single.spec.ts`** — source: ADR-0002 Implementation Guidelines
- **Never hard-code a port or the sub-path prefix in a spec** — read `baseURL` — source: ADR-0002 Implementation Guidelines
- **Never create the worker, send UCI or parse engine output outside `engine`; never import from `prototypes/`** — source: ADR-0003 Implementation Guidelines
- **Never add a hint or analysis path reachable from `ai-opponent` real play** — Pillar 5 — source: ADR-0003 Implementation Guidelines
- **Never add an engine-side delay, minimum think time or priority logic on the coached path** — `bot_wait_ms` belongs to `ai-opponent` — source: ADR-0003 §9
- **Never use one worker per owner, a per-owner queue, a third-party UCI client, or Stockfish Skill Level/UCI_Elo for weakening** — wasm memory, GDD Core Rule 8, small own code, unseeded randomness — source: ADR-0003 Alternatives 1-4
- **Never import `tuning.json` from a module; never keep a default for a missing key** — source: ADR-0003 Implementation Guidelines, ADR-0008 §3
- **Never read draw or game-over state from chess.js (`isDraw`, `isThreefoldRepetition`, `isDrawByFiftyMoves`, `isInsufficientMaterial`, `isGameOver`, `loadPgn`, its history) except checkmate and stalemate** — source: ADR-0004 §1, Implementation Guidelines
- **Never use the library's `move()` as the legality test and never let it pick a promotion piece (`e2e4q` is accepted by chess.js 1.4.0)** — source: ADR-0004 §3
- **Never write your own move generator or switch chess library** — source: ADR-0004 Alternatives 2, 3
- **Never let a library exception escape `rules`** — source: ADR-0004 Implementation Guidelines
- **Never delete a corrupt record, retry a failed write, inspect `data`, or batch several records in one transaction** — source: ADR-0005 Implementation Guidelines
- **Never use localStorage plus a heartbeat, an IndexedDB wrapper library (idb, Dexie), or structured-clone values instead of the JSON string** — source: ADR-0005 Alternatives 1-3
- **Never assume an API exists in the current context** — source: ADR-0005 Implementation Guidelines
- **Never use an i18n library, a regex scan of `t('…')` as the key check, a backslash escape, or a concatenated `string` key; never put `⟦` in a string file or in `dist/`** — source: ADR-0007 Alternatives 1, 2, 4; Implementation Guidelines
- **Never use `innerHTML` for text from `t`/`tData`** — source: ADR-0007 §3, Implementation Guidelines
- **Never hard-code a tuning value in a module, in that module's tests, or in `app`; never cast the JSON (`as`); never import anything under `tests/` from `src/`** — source: ADR-0008 Implementation Guidelines
- **Never replace the tuning data with a TypeScript constants module, a runtime validator at startup, the `{ value, min, max, step }` format, one file per module, or per-AC tests only** — source: ADR-0008 Alternatives 1-5

### Performance Guardrails
- **Bus listeners**: synchronous and light; nesting depth ≤ 16 — source: ADR-0001 Performance Implications, §4
- **Engine**: runs off the main thread; extra transfer 1.85 MB loaded in the background at app start; depth-14 search about 150–800 ms on one dev PC (spike) — source: ADR-0002, ADR-0003 Performance Implications
- **Coached path**: worst case from the learner's move to the bot's move is 4550 ms (`analysis_time_cap_ms` and `play_time_cap_ms` 1500 each; AC 29 maximum ≤ 4600 ms); the median is NOT SOURCEABLE until measured — source: ADR-0003 §9
- **Storage**: `open()` bounded by `open_timeout_ms` (5000 ms, provisional, NOT SOURCEABLE); `lock_wait_ms` 1500 ms provisional — both in `tuning.json` — source: ADR-0005 Performance Implications
- **Tuning**: the bundle gains about 2 KB of JSON (estimate); the gate ships no code — source: ADR-0008 Performance Implications

---

## Core Layer Rules

*Applies to: curriculum (lesson data and content checks), board (input, rendering, animation)*

### Required Patterns

**Curriculum**
- **Keep one lesson per file `data/curriculum/lessons/<lessonId>.json` (file name = id); lesson files hold only i18n keys, never visible text** — source: ADR-0006 §1, Implementation Guidelines
- **Store `level` as the `id` of a level and compare levels only through `levelOrder()`** — source: ADR-0006 §2, Implementation Guidelines
- **Read limits (`EX_MIN` … `maxMovesCap`) from `curriculum.json`** — source: ADR-0006 Implementation Guidelines
- **Generate `src/core/curriculum/generated/lessons.generated.ts` (static JSON imports of every `published` and `retired` lesson) with `tools/content/build-index.mjs`; drafts only with `--include-drafts` (`dev`); keep the file git-ignored and always regenerate it** — source: ADR-0006 §3
- **Keep `lesson(id)` returning a `Promise`; an unknown `lessonId` returns `null`; the runtime does not re-validate lesson data** — source: ADR-0006 §3
- **Validate content in the Vitest `content` project with pure `validateLesson(lesson, ctx)`: findings are errors for `published`/`retired`, warnings for `draft`; write `.vitest/content-report.json`** — source: ADR-0006 §4
- **Run the release gate as `tools/content/check.mjs --release`, setting `CONTENT_RELEASE=1` from Node** — source: ADR-0006 §4
- **Compute the answer hash only in `tools/content/hash.mjs` (canonical JSON, SHA-256 via `node:crypto`), shared by the content tests and `publish`; store lowercase UCI and 6-field FEN** — source: ADR-0006 §5
- **Let only `tools/content/publish.mjs` (author-run) write `published-ids.json`, deciding from `.vitest/content-report.json`** — source: ADR-0006 §5
- **Write build tools as `.mjs` with JSDoc types (no `@enum`, `@class`, Closure-style types)** — source: ADR-0006 §5
- **Configure Vitest `test.projects` in `vite.config.ts`: `unit` (excluding `tests/unit/curriculum/content/**`), `content`, `tuning`** — source: ADR-0006 §4, ADR-0008 §5

**Board**
- **Split the board into a pure `model/`, a thin `view/` (the only DOM code) and a shell `index.ts` that takes an injected `BoardView`; `createBoard` creates no DOM nodes** — source: ADR-0009 §1, Implementation Guidelines
- **Pass `now` as the first argument of every model call; the model never reads a clock, returns events instead of emitting, and never calls the bus** — source: ADR-0009 §1, Implementation Guidelines
- **Deliver events through a non-reentrant outbox only after the state is committed and rendered; the shell never emits while it is draining** — source: ADR-0009 §3
- **Put pointer listeners on the root `<svg>` (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `lostpointercapture`); set `pointer-events: none` on every child; set CSS `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none`; suppress `contextmenu` on the root** — source: ADR-0009 §2
- **On `pointerdown`, ignore it if a gesture is active or a mouse button is not the primary one; call `setPointerCapture` inside try/catch; end each gesture exactly once (`up` or `cancel`) and ignore a `lostpointercapture` after it** — source: ADR-0009 §2
- **Call `getBoundingClientRect()` once at `pointerdown`, re-read it after a `scroll` (window, capture phase) or `resize`, and subtract the `xMidYMid meet` offset; cancel an active gesture from a `ResizeObserver` on the root** — source: ADR-0009 §2
- **Update the dragged piece's transform inside the pointer handler (not a frame callback), as a transform change on one element** — source: ADR-0009 §2
- **Animate by time-based interpolation with an injected clock and `FrameScheduler`; read `clock.now()` inside each frame callback; request frames only while `needsFrame`; start a queued move at `previous.start + previous.duration`; keep easing a pure, monotonic function with no overshoot** — source: ADR-0009 §3
- **Return `move-played` at slide start and `move-landed` at arrival; neither for `instant`; none for a cut slide** — source: ADR-0009 §3
- **Read `deps.reducedMotion()` when each animation is created; when true every duration is 0 and both events still come out** — source: ADR-0009 §4
- **Render one `<svg viewBox="0 0 8 8">` with CSS `aspect-ratio: 1 / 1` and fixed layer order; build marks with `createElementNS` and attributes; coordinates labels by `textContent`** — source: ADR-0009 §5
- **Take every F2/F3 number from `deps.tuning` (section `board`); the easing curve is the only constant of that kind in `geometry.ts`** — source: ADR-0009 Implementation Guidelines
- **Turn a bad UCI, annotation role or tile name into a `LogItem` and drop it; the board never throws and shows no error to the player** — source: ADR-0009 Implementation Guidelines
- **Let only the `board` module write into `board.element`; only the view may use `createElementNS`** — source: ADR-0009 Implementation Guidelines

### Forbidden Approaches
- **Never import `data/curriculum/lessons/` from runtime code (only the generated index) or `data/mistake-detection/topics.json` from anything under `src/`** — source: ADR-0006 Implementation Guidelines, ADR-0001 §2
- **Never let the build or CI write `published-ids.json`, or hash with a second implementation** — source: ADR-0006 Implementation Guidelines
- **Never decide `publish` from console output or the exit code alone** — use `.vitest/content-report.json` — source: ADR-0006 Implementation Guidelines
- **Never use `import.meta.glob`, a Vite plugin, or one file per level for lessons; never use a JSON Schema library; do not lazy-load content per level in the MVP** — drafts would ship / unsourced under Vite 8 / no benefit at MVP size — source: ADR-0006 Alternatives 1-4
- **Never set an environment variable with an inline `VAR=value` prefix in `package.json`** — breaks Windows `cmd` — source: ADR-0006 Implementation Guidelines
- **Never reference `document`, `window`, `navigator`, `SVG*`, `Element`, `performance`, `requestAnimationFrame` or `setTimeout` under `src/core/board/model/` (a test scans for them)** — source: ADR-0009 Implementation Guidelines
- **Never attach a handler to a child of the board root, or call `getBoundingClientRect()` per frame** — source: ADR-0009 Implementation Guidelines
- **Never use the Web Animations API, CSS transitions/`transitionend`, jsdom/happy-dom tests of the board, separate mouse/touch handlers, HTML5 drag-and-drop, or Canvas 2D for the board** — source: ADR-0009 Alternatives 1-5
- **Never run an idle frame loop or drive animation from a per-frame delta** — a hidden tab would overshoot — source: ADR-0009 §3

### Performance Guardrails
- **Board**: at most two moving pieces per frame, transform-only updates, one `getBoundingClientRect()` per gesture, a frame loop only while animating — source: ADR-0009 Performance Implications
- **Curriculum**: all published lessons in memory (MVP about 8 lessons, size not measured); content is part of the main bundle — source: ADR-0006 Performance Implications

---

## Feature Layer Rules

*Applies to: mistake-log export (the other Feature modules have no accepted ADR beyond ADR-0001, ADR-0003 and ADR-0004)*

### Required Patterns
- **Build the export in `mistakeLog.buildExport()`: synchronous, pure data (`{ fileName, text, notPersisted }`), no storage call, no state change** — source: ADR-0012 §1
- **Put no `await` between the export tap and `fileSaver.saveText`** — source: ADR-0012 §1, Implementation Guidelines
- **Use `deps.wallClock: { nowMs() }` (epoch ms, `Date.now` wrapped by `app`) for `exportedAt` and `endedAt`, not the monotonic `clock`** — source: ADR-0012 §1
- **Create `deviceId` once through `deps.idSource.newId()` at hydrate and write it with the next `put`** — source: ADR-0012 §1
- **Store each game's `pgn` as built by `ai-opponent` at game end (`rules.pgn(g, headers)`); export it unchanged and call no `rules` function at export time; omit `pgn` when it is absent** — source: ADR-0012 §1
- **Write exactly the payload of mistake-log rule 9 and AC 27 (`schema: 'ichess-mistakelog'`, `schemaVersion: 1`, `exportedAt`, `deviceId`, `tabGuard`, constants, `learnedTimestamps`, games, `droppedGames`, `corruptEntries`, pairs, `B`, `A`, `R`, `warnings`); name the file `ichess-mistakelog-<device8>-<YYYYMMDD-HHmm>.json` (UTC); text is `JSON.stringify(payload, null, 2)` + `\n`, UTF-8, no BOM** — source: ADR-0012 §1, §2
- **Add `'not-persisted'` to `warnings` per the status table (ready + empty retry list is the only "no")** — source: ADR-0012 §1
- **Raise `schemaVersion` when a field's name, type or meaning changes (adding a field does not)** — source: ADR-0012 §1, Implementation Guidelines
- **Build the only `FileSaver` in `src/app/file-saver.ts`: `Blob` → `URL.createObjectURL` → hidden `<a download>` click → revoke after `REVOKE_DELAY_MS` (60 000 ms); it never throws and returns `{ ok: false, reason }` on failure** — source: ADR-0012 §3
- **Take every constant in the file from `deps.tuning.mistakeLog`** — source: ADR-0012 Implementation Guidelines
- **Keep the whole identifiers `window`, `document`, `navigator`, `Blob` and `URL.createObjectURL` out of `src/feature/mistake-log/` (word-boundary grep unit test)** — source: ADR-0012 Implementation Guidelines

### Forbidden Approaches
- **Never create a `Blob` for download, `URL.createObjectURL`/`revokeObjectURL`, a `download` link, `showSaveFilePicker` or `navigator.share` outside `src/app/file-saver.ts`** — source: ADR-0012 Implementation Guidelines
- **Never use `showSaveFilePicker`, Web Share with a file, a `data:` URL, or a copy-by-hand text box for the export** — limited availability / JSON not listed / unknown size limits / owner chose no fallback — source: ADR-0012 Alternatives 1-4
- **Never write a verdict, a name, an email or any identifier other than `deviceId` into the file** — source: ADR-0012 Implementation Guidelines
- **Never delete or change stored data while exporting, and never treat `{ ok: true }` as proof the file was saved (the UI text must not claim it)** — source: ADR-0012 Implementation Guidelines
- **Never replay games at export time** — about 1.45 s for 200 games, over AC 32 — source: ADR-0012 §1

### Performance Guardrails
- **Export**: ≤ 1000 ms for 200 games on a PC (AC 32); `JSON.stringify` about 1 ms for 470 KB; one `rules.pgn` per game runs in `ai-opponent` at game end, off the tap — source: ADR-0012 Performance Implications, §1

---

## Presentation Layer Rules

*Applies to: audio (feedback sounds, mute), screen routing and browser Back*

### Required Patterns

**Audio**
- **Build the `SoundPlayer` in `app` (`createWebAudioPlayer({ urls, enabled, createContext, fetch })`); only it touches `AudioContext`, `fetch` for sounds and `AudioBufferSourceNode`; no I/O at construction, the context is created inside `load()`** — source: ADR-0010 §1
- **Pass `enabled: location.protocol !== 'file:'`; when false, `load()` creates no context and fetches nothing, and `audio` is `unavailable` and logs warnings, never console errors** — source: ADR-0010 §1, §2, Implementation Guidelines
- **Make `load()` never reject (resolve `{ failed }`), make `play(key)` synchronous (new source per sound, one master `GainNode` at 1), and start it synchronously inside the event handler — no `setTimeout`, `requestAnimationFrame` or `await` between `move-landed` and `start(0)`** — source: ADR-0010 §1, Implementation Guidelines
- **Forward every gesture from `app` (`document` listeners in capture phase for `pointerup`, `click`, `keydown`, kept for the whole session) to `audio.gesture()`; call `player.resume()` synchronously inside that handler; unlock on `pointerup`, `click`, or `keydown` other than Esc** — source: ADR-0010 §4
- **Drop (never queue or replay) a sound requested while locked, hidden, muted, not loaded or missing; stay silent for any outcome the mapping does not list** — source: ADR-0010 Implementation Guidelines
- **Map `move-landed` to `move.check` > `move.capture` > `move.place` (one sound per move); `exercise-result` solved outcomes → `feedback.correct`; `practice-complete` and a passing `check-graded` → `feedback.complete`; read payload fields through one adapter** — source: ADR-0010 §3
- **Make `lesson-runner` emit `exercise-result` from its `move-landed` listener for the solving move, not from `move-played`** — source: ADR-0010 §3
- **Ship five files in `public/audio/` (`move-place`, `move-capture`, `move-check`, `feedback-correct`, `feedback-complete`): WAV, mono, 16-bit PCM, 44.1 kHz, each ≤ 100 KB; compute URLs in `app` as `new URL(import.meta.env.BASE_URL + 'audio/<name>.wav', document.baseURI)`; give a replaced sound a new file name** — source: ADR-0010 §2
- **Add an `assets/provenance.yaml` entry for every shipped file (origin `you`, `cc0`, `bought` or `licensed`); name placeholders `_ph` and keep them out of `dist/`** — source: ADR-0010 §2
- **Keep `audio` free of `document`, `window`, `navigator` and `matchMedia` (grep unit test) except `createMuteControl`, which takes `document` by injection; import the storage type as `import type { Storage as AppStorage }`** — source: ADR-0010 Implementation Guidelines
- **Persist mute as `settings/audio` = `{ muted: boolean }`; anything else means sound on; only `audio` writes it** — source: ADR-0010 §4

**Screen routing and Back**
- **Route every screen change through `ScreenRouter`; build `HistoryPort` in `src/app/history-port.ts`, the only code that touches `history`, `popstate` or navigation, and wrap every call in try/catch returning `false`** — source: ADR-0011 Key Interfaces, Implementation Guidelines
- **Keep the URL unchanged (no hash, path or query); history is the base entry plus at most one marker `{ ichessScreen: true }` and always `href` = the current `location.href`** — source: ADR-0011 §1, §2
- **Decide `push()` and `back()` from `hasMarker()` read at that moment; read `hasMarker()` and router state synchronously at the start of the `popstate` handler; set `expectedPops = 1` before calling `back()`** — source: ADR-0011 §2, §3, Implementation Guidelines
- **On Back, ask the screen's `LeaveGuard.requestLeave()` first; `push()` again only from a `'stayed'` answer inside the Stay tap, and only from `open` (a tap) otherwise** — source: ADR-0011 §3
- **Keep one pending leave shared by Back and `leave()`; a guard must resolve on every path and resolves `'stayed'` only from inside the Stay tap** — source: ADR-0011 §5
- **Allow `open` only from Home and `replace` only on the edge table `lesson→lesson`, `game→analysis`, `analysis→lesson` (identical to the GDD States table); return `false` while a leave is pending or inside `POP_SETTLE_MS` (1000 ms, a judgement)** — source: ADR-0011 §5
- **Give `coach` Home's built-in guard that resolves `'left'` at once** — source: ADR-0011 §5
- **Call `start()` from `app` in the init order and clear a leftover marker at boot** — source: ADR-0011 §4
- **Drive the router's time through the injected clock in tests (never `vi.useFakeTimers()`), with a fake `HistoryPort` that delivers `popstate` both at once and late** — source: ADR-0011 Implementation Guidelines
- **Keep `src/presentation/home/` router files free of `window`, `document`, `history` and `location` (grep unit test)** — source: ADR-0011 Implementation Guidelines

### Forbidden Approaches
- **Never use `window.history` or a bare `history.` (the regex `(?<![.\w$])history\.` and `window.history`), `pushState`, `replaceState`, `popstate`, `location.href =`, `location.hash`, `location.assign/replace/reload` outside `src/app/history-port.ts`** — source: ADR-0011 Implementation Guidelines
- **Never put a screen id, lesson id or data in the history state or URL, use fragment links, or keep a separate "entry pushed" flag** — source: ADR-0011 Implementation Guidelines
- **Never call `push()` in the `popstate` handler** — an entry without user interaction gets skipped by Chrome on the next Back (spike) — source: ADR-0011 §3
- **Never add `beforeunload`, `hashchange` or Navigation API handlers without a new ADR** — source: ADR-0011 Implementation Guidelines
- **Never use hash routes, path routes, "no history integration", restore-first Back, or the Navigation API for Back** — source: ADR-0011 Alternatives 1-5
- **Never use `HTMLAudioElement`, runtime-generated sounds, MP3 or Opus/OGG, or Vite `?url` imports of `assets/audio/`** — source: ADR-0010 Alternatives 2-5
- **Never unlock audio on a touch `pointerdown`, remove the gesture listeners after the first unlock, or let `play()` call `resume()`** — source: ADR-0010 §4, Alternative 6
- **Never let `audio` own the DOM listeners** — source: ADR-0010 Alternative 7
- **Never add a volume control, music, voice or vibration without amending ADR-0010 and the GDD; never play a sound for an error, loss, draw, resignation, flagged mistake or screen change** — source: ADR-0010 Implementation Guidelines
- **Never ship a `_ph` file or a file without a provenance entry; never import a sound file** — source: ADR-0010 Implementation Guidelines

### Performance Guardrails
- **Audio**: each file ≤ 100 KB, about 170 KB in total, decoded about 2 s (< 1 MB); sound starts synchronously at `move-landed`; the start-latency threshold is NOT SOURCEABLE (the measured number is recorded in the ADR's Validation Criteria) — source: ADR-0010 §1, §2, Engine Compatibility, Performance Implications
- **Routing**: one `pushState` per screen opened from Home and per Stay; at most one `back()` per leave; no timers or polling — source: ADR-0011 Performance Implications

---

## Global Rules (All Layers)

### Naming Conventions
| Element | Convention | Example | Source |
|---------|-----------|---------|--------|
| Classes | PascalCase (types and interfaces too) | `GameHook` | `naming.classes` in project.yaml |
| Variables | camelCase | `newState()` | `naming.variables` in project.yaml |
| Event keys (`EventMap`) | kebab-case | `'move-played'` | `naming.signals` in project.yaml; ADR-0001 §4 |
| Event handlers and callback registrations | `on<Event>` camelCase | `onMovePlayed`, `onStateChange(fn)` | `naming.signals` in project.yaml |
| Files | kebab-case | `rules.ts` | `naming.files` in project.yaml |
| Constants | SCREAMING_SNAKE | `STEP` | `naming.constants` in project.yaml |
| Tuning data keys | snake_case (the GDDs' own names; deliberately not SCREAMING_SNAKE) | `lock_wait_ms` | ADR-0008 §2 |

> **Event names — decided 2026-12-21 (owner).** `EventMap` keys stay kebab-case as the ADRs write them (`move-landed`, `move-played`, `exercise-result`, `storage-status`). Handler functions and callback-registration methods use `on<Event>` camelCase. The former `on_event_name` in `project.yaml` was a template leftover and is replaced.

### Performance Budgets
| Target | Value | Source |
|--------|-------|--------|
| Framerate | 60 fps | technical-preferences.md (not in project.yaml) |
| Frame budget | 16.6 ms | technical-preferences.md (not in project.yaml) |
| Draw calls | not configured (DOM/SVG project, no draw-call budget) | technical-preferences.md `[TO BE CONFIGURED]` |
| Memory ceiling | not configured | technical-preferences.md `[TO BE CONFIGURED]` |

### Approved Libraries / Addons
- **`chess.js` 1.4.0** — approved for rules; imported only by `foundation/rules` — source: ADR-0004
- **`stockfish` 19.0.1 (lite-single)** — approved for the engine; loaded only by `foundation/engine`, GPL-3.0 open decision — source: ADR-0003
- **`@types/node` 24.19.4** — devDependency for tests and tools — source: ADR-0001 §3
- **`vite` 8.3.4, `typescript` 7.0.2, `vitest` 5.0.5, `@playwright/test` 1.64.1, `vite-plugin-singlefile` 2.3.3** — the pinned toolchain — source: `docs/engine-reference/web/VERSION.md`, `package.json`
- Everything else needs an ADR: no i18n, IndexedDB, UCI or import-rule library — source: ADR-0007, ADR-0005, ADR-0003, ADR-0001 Alternatives

### Forbidden APIs (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1)
These APIs are deprecated, removed or unverified for the pinned toolchain (three.js, Phaser and PixiJS rows do not apply: the project uses SVG + DOM and no library):
- `build.rollupOptions`, `worker.rollupOptions` — use `build.rolldownOptions`, `worker.rolldownOptions` (Vite 8)
- `esbuild: {…}` — use `oxc: {…}`; `optimizeDeps.esbuildOptions` — use `optimizeDeps.rolldownOptions`; `build.minify: 'esbuild'` — Oxc is the default; `transformWithEsbuild` — use `transformWithOxc` (Vite 8)
- `output.manualChunks` — use Rolldown `codeSplitting` (Vite 8); `splitVendorChunkPlugin` — removed (Vite 7)
- `server.hmr` WebSocket options (`protocol`, `host`, `port`, …) — use `server.ws` (Vite 8.1)
- `moduleResolution: node` / `node10` / `classic` — use `bundler` or `nodenext`; `baseUrl` — use `paths` relative to the project root; `import … asserts {…}` — use `import … with {…}` (error in TypeScript 7)
- Vitest `workspace` — use `projects`; `maxThreads` / `maxForks` — use `maxWorkers`; `test(name, fn, { … })` options as third argument — use `test(name, { … }, fn)`; `test.sequential` / `describe.sequential` — removed (Vitest 5)
- Playwright `page.accessibility` — use Axe; `videosPath` / `videoSize` — use `recordVideo`
- Source: `docs/engine-reference/web/deprecated-apis.md` (Toolchain section)

### Cross-Cutting Constraints
- **Run `npm run gen` first in every npm script that runs `tsc`, Vite or Vitest; `dev` runs `gen --include-drafts`** — source: ADR-0006 §6, ADR-0007 §7
- **Order `build` as: `gen` → `tools/content/check.mjs --release` → `vitest run --project tuning` → engine copy script → `tsc --noEmit` → `tsc --noEmit -p tsconfig.node.json` → `vite build` → `check-dist.mjs dist`; `build:single` is the same without the content check and the engine copy, with `vite build --mode single` and `check-dist.mjs dist-single`** — source: ADR-0006 §6, ADR-0007 §7, ADR-0008 §5
- **Inject the base URL where code needs it: `import.meta.env.BASE_URL` is `/` in Vitest tests** — source: ADR-0006 Verification (spike 2026-12-18)
- **Use Pointer Events for every pointer interaction; use `touch-action: none` on the element that owns a drag** — source: `docs/engine-reference/web/current-best-practices.md` (Touch, mouse and pen), ADR-0009
- **Start sound only from a gesture (`pointerup`, `click`, or `keydown` other than Esc), never a touch `pointerdown`** — source: `current-best-practices.md` (Sound starts after a gesture), ADR-0010
- **Make a `requestAnimationFrame` loop survive a hidden tab: the first frame after a pause has a huge delta, so clamp it, or (as the board does) store each animation's `start` and `duration` and read the clock instead of a delta** — source: `current-best-practices.md` (Time and the hidden tab), ADR-0009 §3
- **Serve `dist/` over http; `dist-single/` is the only build that runs from `file://`, has no engine, no sounds, and no `public/` files** — source: `current-best-practices.md` (`file://`), ADR-0002 Decision 5
- **Node `^22.12 || ^24 || >=26`** — source: `docs/engine-reference/web/VERSION.md`, `package.json` `engines`
- **TypeScript 7 defaults (`strict`, `types: []`) apply: list `types` explicitly; `moduleResolution: bundler`** — source: ADR-0001 Engine Compatibility, ADR-0002 §10
