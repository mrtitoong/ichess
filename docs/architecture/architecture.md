# iChess — Hiểu Vì Sao — Master Architecture

## Document Status

- Version: 1
- Last Updated: 2026-12-18 (status, ADR Audit, EventMap `check-graded`, audio and home rows, Open Questions 1/8/9 refreshed after architecture-review 2026-12-17d)
- Engine: Web — Vite 8.3.4, TypeScript 7.0.2 (test: Vitest 5.0.5, Playwright 1.64.1)
- Config at write time: `workflow: standard`, `docs.density: balanced`, `review_mode: lean`, `automation: collaborative`
- GDDs Covered (15 MVP, all Approved): chess-rules, stockfish-integration, interactive-board, curriculum, mistake-detection, consequence-replay, lesson-runner, mastery-check, ai-opponent, post-game-analysis, local-storage, mistake-log, i18n, home-navigation, feedback-audio. Source context: `game-concept.md`, `systems-index.md`.
- ADRs Referenced: ADR-0001 to ADR-0012, all Proposed (2026-12-18). Acceptance order: `architecture-review-2026-12-17d.md`, ADR Dependency Order. When this document was first written (2026-12-10) no ADR existed.
- Depth of GDD reading: Summary and Dependencies of all 15 GDDs, plus Detailed Design of local-storage, stockfish-integration, ai-opponent, interactive-board and parts of mistake-detection and mastery-check. The remaining Detailed Design, Formulas and Acceptance Criteria sections were **not** scanned. The requirement baseline below is therefore system-level and provisional.
- TD-ARCHITECTURE: 2026-12-10 — skipped — lean mode
- LP-FEASIBILITY: 2026-12-10 — skipped — lean mode

## Technology Decisions Made in This Session

These are decisions of the project owner taken while writing this document. They are not ADRs yet (see Required ADRs).

| Decision | Choice | Consequence |
|---|---|---|
| Board rendering | **SVG + DOM** | `project.yaml` updated to `rendering: "SVG + DOM"` (2026-12-10). Gives keyboard focus, aria, shapes for colour-blind users, crisp scaling. |
| Release form | **Static `dist/`**, `base: './'`; Stockfish worker + wasm in `public/` | `build:single` (singlefile) cannot inline `public/`; it stays only as an engine-less boot smoke test. Engine tests run through `vite preview`. |
| UI | **Plain TypeScript**, own router, typed event bus, no UI framework | More hand-written UI code; fewer unverified dependencies. |

Proposed but not decided (each becomes an ADR): chess.js 1.4.0 behind a `rules` module; Stockfish 19 lite WASM, single-threaded, one Worker; curriculum as one JSON file per lesson validated by Vitest tests (ADR-0006); small in-house i18n; IndexedDB behind a wrapper; Web Audio.

## Engine Knowledge Gap Summary

Engine: Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1). The pinned reference assumes the model's knowledge ends near Vite 6.3, TS 5.8, Vitest 3.1.

**HIGH RISK** (verify against `docs/engine-reference/web/` before deciding)
- **Vite 8** (Rolldown and Oxc replace Rollup and esbuild): `build.rollupOptions` / `worker.rollupOptions` → `rolldownOptions`, `esbuild` → `oxc`, `manualChunks` object form removed. Affects worker and wasm packaging and chunking.
- **TypeScript 7** (native compiler, no JS API): `strict` default, `types: []` default, `moduleResolution: bundler`, deprecated options are errors.
- **Vitest 5**: `projects` instead of `workspace`, `clearMocks` default true, `vi.mock` only at top level, `.vitest/` report folder.

**MEDIUM RISK**: Vite 7/8 default browser targets (Chrome/Edge 111, Firefox 114, Safari 16.4), relevant to club tablets.

**LOW RISK** (sourced in `current-best-practices.md`): Web Audio unlock rules, Pointer Events and `touch-action`, `visibilitychange`, `file://` behaviour.

**NOT SOURCEABLE** (not covered by `docs/engine-reference/web/`; nothing may be decided from recall):
- Loading a Stockfish worker + wasm under Vite 8, including the `build:single` conflict.
- Browser storage mechanism, quota, persistent-storage request, detecting another open tab.
- UI layout, routing, touch-target sizes (the reference has no UI page).
- i18n library or file format, plural rules.
- CSS/WAAPI animation and `prefers-reduced-motion` behaviour.
- `crypto.randomUUID()` availability for `gameId`.
- Licensed piece sets and sound sources.
- Stockfish lite performance on the club's tablets (not measured).

**Systems touching HIGH/MEDIUM risk:** engine (worker/wasm packaging), the whole build and test pipeline, curriculum build-time validators.

## System Layer Map

```
┌──────────────────────────────────────────────────────────────────┐
│ PRESENTATION   #14 home-navigation (sole screen router)           │
│                #16 feedback-audio                                 │
├──────────────────────────────────────────────────────────────────┤
│ FEATURE        #5 mistake-detection    #6 consequence-replay      │
│                #7 lesson-runner        #8 mastery-check           │
│                #9 ai-opponent          #10 post-game-analysis     │
│                #12 mistake-log                                    │
├──────────────────────────────────────────────────────────────────┤
│ CORE           #3 interactive-board (SVG + DOM)                   │
│                #4 curriculum (+ topic catalogue)                  │
├──────────────────────────────────────────────────────────────────┤
│ FOUNDATION     #1 rules (chess.js)   #2 engine (Worker + WASM)    │
│                #11 storage           #13 i18n                     │
│                events (typed bus)    shared-types (types only)    │
├──────────────────────────────────────────────────────────────────┤
│ PLATFORM       Browser: DOM/SVG, Web Worker, WASM, IndexedDB,     │
│ (no project    Web Audio, Pointer Events.  Tooling: Vite 8, TS 7  │
│  code)                                                            │
└──────────────────────────────────────────────────────────────────┘
```

Rules:
- Upper layers call lower layers. Lower layers never import upper layers; they only emit events.
- Curriculum reads the mistake-detection "mistake type → topic" table at **build time only**, inside Vitest checks. It is never a runtime import (resolves the Curriculum ↔ Mistake-detection loop from `systems-index.md`).
- Board and Curriculum share the annotation-role vocabulary (`threat`, `safe`, `idea`) through the `shared-types` module (Foundation, types only, imports nothing), so Board does not import Curriculum.
- Same-layer imports are allowed only along the fixed edge list of ADR-0001 §2 (engine → rules, storage → i18n, ai-opponent → mistake-detection, ai-opponent / lesson-runner / post-game → consequence-replay, post-game / mistake-log → mastery). Everything else between Feature modules goes through the event bus.
- `app` (composition root, `src/app/`) sits outside the layers and is the only place that builds modules (ADR-0001 §5).

Why these layers: Foundation holds what every system needs and knows nothing about teaching chess; the two third-party wrappers (rules, engine) live there. Core holds the shared board and the curriculum, which owns the topic catalogue that Pillars 2 and 3 rest on. Feature holds systems with their own learning or game rules; mistake-log sits here because it computes metrics from game data and does more than store. Presentation holds two systems no one depends on; audio is an optional layer.

Engine-risk flags for Foundation and Core: engine HIGH (Vite 8 worker/wasm, NOT SOURCEABLE); rules MEDIUM (TS 7 module resolution for chess.js); storage and i18n NOT SOURCEABLE; board LOW–MEDIUM (Pointer Events sourced, layout and animation not); curriculum MEDIUM (Vitest 5 `projects`).

## Module Ownership

18 modules: 15 GDD systems plus 3 infrastructure modules (`events`, `app`, `shared-types`). Layers, import edges and folders: ADR-0001. Names of functions and events come from the GDDs. Exact signatures are settled in stories.

### Foundation

| Module | Owns | Exposes | Consumes | Browser APIs |
|---|---|---|---|---|
| rules (#1) | One game's state, legal moves, result, FEN/PGN, `free-move` mode | Create game from FEN, apply UCI, copy game, end kind, UCI→SAN | chess.js 1.4.0 | none |
| engine (#2) | One Worker running Stockfish, one shared FIFO queue with owner supersede, strength-reduction layer (`beginner-1…4`), engine state | `play` (by level name), `analyse`, level list, state | rules (validate FEN, `moves`, PV) | `Worker`, `WebAssembly` — packaging NOT SOURCEABLE |
| storage (#11) | Local store by namespace, store status, primary-tab state | `loadAll`, `put`, `remove`, `status`, status event | i18n (soft) | IndexedDB, tab detection — NOT SOURCEABLE |
| i18n (#13) | Vietnamese string table, key lookup, missing-key rule (hide text, never show raw key) | `t(key, params)`, key-exists check | — | none |
| events | Typed synchronous bus | `emit`, `on` | shared-types | none |
| shared-types | Event catalogue (`EventMap`, flat keys), annotation roles, UCI/FEN types, result shapes, shared constants | types only | — | none |

`app` (composition root, dependency injection, single start-up function; consumes all modules; `DOMContentLoaded`) is outside the layers (ADR-0001).

### Core

| Module | Owns | Exposes | Consumes | Browser APIs |
|---|---|---|---|---|
| board (#3) | SVG/DOM tree, modes `play`/`view`/`select`, selection, annotation layer, slide animation | `open`, `setGame`, `applyExternalMove`, `showFrame`, `setSelection`; events `move-played`, `move-landed`, `square-tapped` | rules, shared-types (Foundation) | Pointer Events, `setPointerCapture`, `touch-action: none` (sourced); rAF + injected clock; reduced-motion getter in `app` (ADR-0009; `prefers-reduced-motion` NOT SOURCEABLE, verified in app) |
| curriculum (#4) | Level → lesson → exercise, topic catalogue, `refutations`, `habitHints`, `version/status/replacedBy` | Topic → lesson lookup, `checkExercises`, lesson order, lesson-name keys | rules (build-time), i18n (keys) | JSON import, all published content bundled (ADR-0006) |

### Feature

| Module | Owns | Exposes | Consumes |
|---|---|---|---|
| mistake-detection (#5) | Mistake type → topic table, per-move results, scan progress | `beginTurn`, `submitMove`, `endGame`, `takeBack`, `scanGame` | rules, engine, curriculum (catalogue), i18n |
| consequence-replay (#6) | Sessions `exercise` / `coached-move` / `post-game`, game copy for replay | open a session; events `retry-requested`, `dismissed`, `cancelled` | rules, board, mistake-detection results (payload only, no call), curriculum, engine (soft) |
| lesson-runner (#7) | Lesson and exercise state machine, grading of 4 exercise kinds | `open(lessonId, mode)`; events `exercise-result`, `practice-complete`, `check-graded` | board, curriculum, consequence-replay, rules, engine (soft) |
| mastery (#8) | Pass/lock state per lesson, pass threshold | `canPractice`, `canTakeCheck`, `getLessonState`, `nextLesson`, `learnedTimestamps` | curriculum, runner events, storage |
| ai-opponent (#9) | Game session (coached / real-play), game record | create session; events `game-ended`, `scan-finished` | rules, engine, board, mistake-detection, consequence-replay |
| post-game (#10) | Mistake list by topic for the last game | `hasAnalysis()`; events `lesson-link-opened`, `replay-opened` | curriculum, mistake-detection results (payload only, no call), ai-opponent events, mastery, consequence-replay (opens `post-game` session) |
| mistake-log (#12) | Per-game mistake records, before/after metric, data export | metric queries, `buildExport()` (synchronous, pure; ADR-0012; each game's `pgn` is stored from `game-ended`, no replay, amended 2026-12-18) | ai-opponent events, mastery, curriculum, storage, `IdSource`, `wallClock` (epoch ms, ADR-0012) |

### Presentation

| Module | Owns | Exposes | Consumes | Browser APIs |
|---|---|---|---|---|
| home (#14) | Single router (7 screens) as `ScreenRouter`, in-memory `lastActivity`, primary button | `open`, `replace`, `leave`, `show`; Back through the `HistoryPort` | mastery, curriculum, runner, ai-opponent, post-game, mistake-log, storage, i18n | History API only through a `HistoryPort` built by `app`; the URL never changes; base entry plus at most one marker (ADR-0011, Proposed; MDN read 2026-12-17; browser interventions NOT SOURCEABLE, spike concluded on Chrome desktop). The `coach` screen's `LeaveGuard` is Home's own and resolves `'left'` at once (ADR-0011 Decision 5). Coach export through a `FileSaver` built by `app` (ADR-0012, Proposed) |
| audio (#16) | Decoded buffers, state `locked/ready/unavailable`, mute flag | listens only: `move-landed`, `exercise-result`, `practice-complete`, `check-graded` | storage (`settings/audio`), i18n | `AudioContext` + decoded WAV from `public/audio/` through a `SoundPlayer` built by `app`; every `pointerup`/`click`/`keydown` forwarded for the whole session; `visibilitychange` (sourced); mute control built by `app`, mounted by `home` (ADR-0010, Proposed) |

### Dependency diagram (→ direct call, ⇢ events only)

```
PRESENTATION   home → (features, core, foundation)          audio ⇢ board, runner (listens only)
FEATURE   ai-opponent → mistake-detection
          ai-opponent → consequence-replay ← lesson-runner
                        consequence-replay ← post-game → mastery ← mistake-log
          post-game ⇢ ai-opponent    mistake-log ⇢ ai-opponent    mastery ⇢ lesson-runner
CORE      board      curriculum
FOUNDATION rules ← engine    storage → i18n    events    shared-types (used by all)
```
Same-layer arrows are the complete allowed list (ADR-0001 §2); lesson-runner does not call mistake-detection (`lesson-runner.md` Dependencies).

API verification status:
- ⚠️ `new Worker(...)` + `WebAssembly` under Vite 8 — NEEDS VERIFICATION (the reference lists only the `worker.rolldownOptions` rename).
- ⚠️ IndexedDB, tab detection, CSS/WAAPI, `prefers-reduced-motion` — NEEDS VERIFICATION.
- ✔ Pointer Events, `setPointerCapture`, `touch-action`, `AudioContext.resume`, `visibilitychange` — verified in `docs/engine-reference/web/current-best-practices.md`.

## Data Flow

The game has no per-frame update loop. Everything is event-driven. The only thread boundary is the Stockfish Worker.

### 1. Interaction path (one learner move)

```
Pointer Events (SVG)        synchronous                  synchronous
 learner ──► board ── legal moves? ──► rules (chess.js)
                │  ◄── yes / no ──────┘
                ├─ apply move, redraw SVG, slide animation
                ├─ emit  move-played  {uci, san, flags, source}   (bus, sync)
                └─ when piece lands: emit move-landed {flags, motion}
                                      │
              ai-opponent / lesson-runner listen to move-played
              audio listens to move-landed (only listens)
```

Board owns the DOM and animation; rules owns the truth about rules; Board never reasons about rules. `move-played` fires when the slide **starts**; `move-landed` fires when the piece arrives and never for `instant` motion or an interrupted slide. Slide animation: time-based rAF loop with an injected clock (ADR-0009).

### 2. Event path

| Kind | Mechanism | Examples |
|---|---|---|
| Notification (already happened, no veto) | Typed bus, **synchronous**, registration order | `move-played`, `move-landed`, `exercise-result`, `practice-complete`, `check-graded`, `game-ended`, `scan-finished`, `lesson-link-opened`, `replay-opened`, `retry-requested`, `dismissed`, `cancelled`, `storage-status` |
| Request / query (needs an answer) | Direct call, upper layer calls lower | `rules.apply`, `engine.play`, `mastery.canPractice`, curriculum lookup |

Rules: only lower layers emit upward; a throwing listener is caught and logged per listener; a payload is defined once in `events`; a consumer takes data from the payload, never by reading the emitter's state. Synchronous delivery is an architecture decision of this document (the GDDs assume strict ordering, for example writing `flagged` before `takeBack`); its cost is that a slow listener blocks the main thread, which is acceptable because all MVP listeners are light.

### 3. Cross-thread path (the only one)

```
main thread                                    Worker (Stockfish WASM)
engine.play/analyse ──postMessage(UCI)────────►  search
  one shared FIFO queue; a new request from the   │
  same owner cancels the old one (stop if running)│
  ◄──postMessage(bestmove, score, PV)─────────────┘
rules re-validates the returned move ──► then delivered to the caller
```

Only `engine` speaks UCI. Scores are from White's point of view. A late result for a cancelled request is dropped. The Worker loads at app start; states `unloaded → loading → ready / failed`, plus `restarting` after a crash. On `failed`, pending requests get `engine-unavailable` and the Start-game button is locked. Packaging the worker and wasm under Vite 8 is NOT SOURCEABLE.

### 4. Save / load path

```
mastery, mistake-log, audio ──put(ns, key, data)──► storage ──► IndexedDB (ADR)
        ▲                                              │
        └────────── loadAll(ns) after open() ◄─────────┘
```

Storage owns the envelope `{v, writtenAt, data}`, the namespaces `mastery`, `mistakelog`, `meta`, `settings`, and store status (`opening / ready / degraded / unavailable / other-tab`). Each calling module owns the shape of its `data`, its schema version and its `upgrade` steps. Each record is written whole or not at all; no multi-record transactions; storage never retries (the caller keeps data in memory and writes again on the next change). Only the primary tab writes. An in-progress game is not saved in the MVP. `gameId` comes from the injected `IdSource` at game creation (ADR-0005, Proposed).

### 5. Initialisation order

```
1  events
2  i18n                 string table loaded synchronously before any UI
3  rules, curriculum    (all published content bundled; indexes built once, ADR-0006)
4a storage.open()   ──► async, up to open_timeout_ms (provisional 5000 ms, NOT SOURCEABLE)
4b engine.load()    ──► async, never blocks the UI
5  once storage is ready/degraded/unavailable:
      mastery.hydrate, mistake-log.hydrate, audio.start(): reads settings/audio, then loads public/audio/*.wav in the background (ADR-0010)
6  mistake-detection, consequence-replay, lesson-runner, ai-opponent, post-game
      (constructed by DI, no I/O at construction)
7  home: router.start() (subscribes to popstate, clears a stale history marker; ADR-0011), then mounts: loading → home, or → blocked screen when storage = other-tab
   audio stays `locked` until a gesture (pointerup / click / keydown); app forwards gestures for the whole session, so a re-suspended context unlocks again (ADR-0010)
```

`app` builds everything with dependency injection so tests can swap `rules`, `engine` and `storage` for fakes. Home waits for storage but never for Stockfish.

### 6. Worked example: one move in a coached game

```
learner moves ─► board: move-played ─► ai-opponent
ai-opponent ─► mistake-detection.submitMove ─► engine.analyse (before & after, owner mistake-detection:live)
                    │ result {verdict, primary, hidden}
      not a sure mistake ─► ai-opponent releases the bot ─► engine.play ─► board.applyExternalMove
      sure mistake ─► consequence-replay opens a coached-move session (board `view`, showFrame)
               └► dismissed / retry-requested ─► ai-opponent reopens board `play`, setGame, beginTurn
```

This matches `ai-opponent.md` Core Rules 5–7. It is the state-heaviest path, so integration tests should concentrate here.

## API Boundaries

Pseudocode in TypeScript. Types are architecture sketches; final signatures are fixed in stories.

### events

```ts
interface EventMap {   // lives in shared-types (ADR-0001); flat keys only
  'move-played':        { uci: string; san: string; flags: MoveFlags; source: 'learner' | 'external' };
  'move-landed':        { uci: string; flags: MoveFlags; source: string; motion: 'drop' | 'slide' };
  'square-tapped':      { square: Square };
  'exercise-result':    { /* TBD in the lesson-runner story */ };
  'practice-complete':  { lessonId: string };
  'check-graded':       { lessonId: string; verdict: 'pass' | 'fail' /* + counts, requiredCorrect, unlockedLessonId per mastery-check.md; final in the first runner story (OQ 5) */ };
  'game-ended':         { record: GameRecord };   // record includes pgn, built by ai-opponent via rules.pgn at game end (ADR-0012)
  'scan-finished':      { gameId: string; result: ScanResult; scanComplete: boolean };
  'retry-requested':    { sessionId: string };
  'dismissed':          { sessionId: string };
  'cancelled':          { sessionId: string };
  'lesson-link-opened': { gameId: string };
  'replay-opened':      { gameId: string };
  'storage-status':     { status: StorageStatus };
}
interface EventBus {
  emit<K extends keyof EventMap>(k: K, p: EventMap[K]): void;
  on<K extends keyof EventMap>(k: K, fn: (p: EventMap[K]) => void): () => void;
}
```
Invariants: listeners do not throw out of the bus and do not mutate payloads.

### rules

```ts
type R<T> = { ok: true; value: T } | { ok: false; error: { code: RejectCode; detail?: string } };
// GameResult { winner, reason, external, by? } and ExternalEvent: ADR-0004 Key Interfaces (2026-12-18)
interface Rules {
  create(fen?: string, opts?: { drawMode: 'auto' | 'fide'; freeMove?: boolean }): R<Game>;
  validateFen(fen: string): R<true>;
  legalMoves(g: Game, from?: Square): UciMove[];
  apply(g: Game, uci: string): R<AppliedMove>;
  undo(g: Game): R<true>;                    // repeated undo replaces takeBack(g, toPly)
  copy(g: Game): Game;
  status(g: Game): { state: 'playing'|'ended'|'exercise'; turn: 'w'|'b'; check: boolean; result?: GameResult; drawClaimable?: 'threefold'|'fifty-move' };
  external(g: Game, ev: ExternalEvent): R<GameResult>;
  pieceAt(g: Game, sq: Square): Piece | null;
  fen(g: Game): string;  pgn(g: Game, headers: PgnHeaders): R<string>;
  engineExport(g: Game): R<{ fen: string; moves: UciMove[] }>;
  toSan(g: Game, uci: string): R<string>;
}
```
Invariants: no module except `rules` imports chess.js; all exchange is FEN and lowercase UCI; rejections use the `chess-rules.md` code table and never throw; draws, repetition and insufficient material are computed by the wrapper, not the library. Details: ADR-0004 (updated 2026-12-10).

### engine

```ts
type Owner = string;
type EngineState = 'unloaded'|'loading'|'ready'|'searching'|'stopping'|'restarting'|'failed';
type Score = { cp: number } | { mate: number };   // White's point of view
type EngineError =
  | { error: 'cancelled'|'engine-unavailable'|'unknown-level'|'illegal-engine-move'|'invalid-fen' }
  | { error: 'no-move'; reason: string };          // checkmate | stalemate | draw kind from rules
type EngineResult<T> = { ok: true; value: T } | ({ ok: false } & EngineError);
interface Engine {
  play(req: { fen: string; moves?: string[]; level: string; owner: Owner; rng: () => number }):
    Promise<EngineResult<{ uci: string; truncated: boolean }>>;
  analyse(req: { fen: string; moves?: string[]; k?: number; owner: Owner }):
    Promise<EngineResult<{ lines: { uci: string; score: Score | null; pv: string[] }[]; depth: number; truncated: boolean }>>;
  levels(): string[];  state(): EngineState;  cancel(owner: Owner): void;
}
```
Invariants: FEN passes `rules.validateFen` first; `free-move` positions are never sent; scores are from White's view; a new request from the same `owner` cancels the old one; returned moves are re-validated by `rules`; **no hint API exists** (Pillar 5). Guarantees: `play` never fails on timeout; `rng` is injected so tests repeat. Worker `tsconfig` under TS 7 is NEEDS VERIFICATION. Updated 2026-12-10 per ADR-0003 (one shared FIFO queue with owner supersede; adds `invalid-fen`, `no-move` reason, nullable score, `play` `truncated`; no `evaluate`).

### storage

```ts
type Namespace = 'mastery' | 'mistakelog' | 'meta' | 'settings';
type StorageStatus = 'opening' | 'ready' | 'degraded' | 'unavailable' | 'other-tab';
type PutFailure = 'not-ready' | 'other-tab' | 'read-only' | 'unknown-namespace' | 'quota' | 'io';
interface Storage {
  open(): Promise<StorageStatus>;
  loadAll(ns: Namespace): Promise<{ records: Map<string, { v: number; writtenAt: number; data: unknown }>; corruptKeys: string[]; state: 'ok' | 'newer-version' }>;
  put(ns: Namespace, key: string, data: unknown): Promise<{ ok: true } | { ok: false; reason: PutFailure }>;
  remove(ns: Namespace, key: string): Promise<{ ok: true } | { ok: false; reason: PutFailure }>;
  status(): StorageStatus;
  registerSchema(ns: Namespace, version: number, upgrade: (from: number, data: unknown) => unknown): void;
  tabGuard(): 'on' | 'off';
}
// built by `app`, injected into ai-opponent (gameId) and mistake-log (deviceId)
interface IdSource { newId(): string; }
```
Updated 2026-12-11 per ADR-0005 (Proposed): IndexedDB + Web Locks; `PutFailure`, `tabGuard`, `IdSource` added.
Invariants: `loadAll` only after `open()`; unknown namespace is rejected; storage never inspects `data`. Guarantees: each record is written whole or not at all; corrupt data is never deleted; a namespace with a newer schema version becomes `read-only`.

### board

```ts
type Motion = 'slide' | 'instant';
interface BoardSession { mode: 'play'|'view'|'select'; orientation: 'w'|'b'; showLegalMoves: boolean; movableSide: 'w'|'b'|'both'|'none' }
interface Board {
  readonly element: SVGSVGElement;        // mounted by home; no other module writes into it (ADR-0009)
  open(session: BoardSession): void;
  setGame(game: Game, motion: Motion): void;
  applyExternalMove(uci: string): void;
  showFrame(f: { fen: string; annotations: Annotation[]; lastMove?: string; checkSquare?: Square; motion: Motion }): void;
  setSelection(squares: Square[]): void;
  setMovableSide(s: BoardSession['movableSide']): void;
  dispose(): void;
}
```
Updated 2026-12-16 per ADR-0009 (Proposed): `createBoard(deps: BoardDeps)`; `deps.view` is a `BoardView` built by `app` (`createSvgBoardView()`, a fake in tests), together with `clock`, `frame` and `reducedMotion`; events are delivered through a non-reentrant outbox in model order.
Invariants: Board does not decide rules and does not know the engine; annotation roles are only `threat|safe|idea` (others dropped and logged); `showFrame`, `setGame` and `open` jump immediately and clear the queue; `applyExternalMove` queues FIFO. Guarantees: `move-played` fires at slide start, `move-landed` at arrival, never for `instant` or an interrupted slide. Note: the GDDs write `setGame(game, instant)` as shorthand for passing `instant` as `motion`; this is consistent with `setGame(game, motion)`.

### mistake-detection

```ts
interface MistakeDetection {
  beginTurn(pBefore: string, moves: string[]): void;
  submitMove(m: string): Promise<TurnResult>;
  endGame(reason: 'resign'|'abandoned'|'bot-move'|'aborted'): void;
  takeBack(toPly: number): void;                       // reset only, no analysis
  scanGame(g: { startFen: string; moves: string[]; learner: 'w'|'b'; result: GameResult }): Promise<ScanResult>;
}
```
Invariants: in `real-play` no engine request is made during the game; only the learner's moves are graded; `scanGame` receives `result` but does not use it. The GDD states the final signature is settled with ai-opponent Open Question 10.

### mastery and curriculum

```ts
interface Mastery {
  canPractice(id: string): boolean;  canTakeCheck(id: string): boolean;
  getLessonState(id: string): 'passed' | 'check-ready' | 'open' | 'locked';
  nextLesson(): string | null;  currentLevel(): number;
  learnedTimestamps(id: string): { firstPracticedAt?: number; passedAt?: number };
}
interface Curriculum {
  lessons(): LessonSummary[];  lesson(id: string): Promise<Lesson | null>;
  levelOrder(levelId: string): number;   // ADR-0006: lesson `level` is a level id; compare by order
  lessonForTopic(topic: string, learnerLevel: number): LessonRef | null;   // name provisional
  topics(): TopicCode[];  checkExercises(id: string): Exercise[];
}
```
Invariants: `mastery` does not block the runner (Home asks first); only `curriculum` knows the topic → lesson lookup (curriculum Core Rule 5).

### Remaining modules (entry points and events; signatures belong to stories)

| Module | Entry | Emits | Listens |
|---|---|---|---|
| lesson-runner | `open(lessonId, mode)`; `requestLeave()` (ADR-0011) | `exercise-result`, `practice-complete`, `check-graded` | `move-played`, `square-tapped`, `dismissed`, `retry-requested`, `cancelled` |
| consequence-replay | open session `exercise` / `coached-move` / `post-game` | `retry-requested`, `dismissed`, `cancelled` | — |
| ai-opponent | create session (mode, colour, level); `requestLeave()` (ADR-0011: confirm while running, none while scanning) | `game-ended`, `scan-finished` | `move-played`, `retry-requested`, `dismissed`, `cancelled` |
| post-game | `hasAnalysis()`; `requestLeave()` (ADR-0011) | `lesson-link-opened`, `replay-opened` | `game-ended`, `scan-finished` |
| mistake-log | metric queries, export | — | `game-ended`, `scan-finished`, `lesson-link-opened`, `replay-opened` |
| audio | `start()`, `setMuted(muted)`, `isMuted()`, `gesture(e)`, `state()`; `createMuteControl` mounted by home (ADR-0010) | — | `move-landed`, `exercise-result`, `practice-complete`, `check-graded` |
| home | `ScreenRouter`: `start`, `open`, `replace` (edge table), `leave`, `show` (ADR-0011); Back through the `HistoryPort` | — | `game-ended`, `scan-finished`, `storage-status` |

Contracts use plain TypeScript types. The one browser type in a boundary is `Worker`, inside `engine`.

## ADR Audit

**Superseded 2026-12-18.** The 2026-12-10 audit here (no ADRs, 0 of 22 provisional requirements covered) is replaced by the outputs of `/architecture-review`, which regenerates them on each run:

- Traceability matrix: `docs/architecture/requirements-traceability.md` (permanent IDs in `tr-registry.yaml`).
- Latest review: `docs/architecture/architecture-review-2026-12-17d.md`, verdict CONCERNS. 29 requirements: 0 covered by Accepted ADRs, 25 covered by Proposed ADRs, 4 partial (TR-stockfish-002, TR-mistake-detection-001, TR-mistake-detection-003, TR-lesson-runner-001), 0 gaps. ADRs with an Engine Compatibility section: 12 of 12.

No coverage table is kept here, so this document cannot drift from the matrix.

## Required ADRs

At `standard` only the critical ADRs are listed. Numbers are a proposed order, not final IDs.

### Must have before coding (Foundation and Core)

| # | ADR | Covers | Source status |
|---|---|---|---|
| 1 | Layers, event bus and event catalogue (4 layers + Platform, sync bus, dependency direction, composition root, DI) | all; TR-home-001 | Internal decision |
| 2 | Build, packaging and release (Vite 8 + TS 7 + Vitest 5, static `dist/` with `base: './'`, `public/` for worker/wasm, role of `build:single`) | TR-build-001, TR-stockfish-002 | ⚠️ Worker/wasm under Vite 8 NOT SOURCEABLE — needs a spike before Accepted |
| 3 | Stockfish: packaging, worker protocol, GPL-3.0 | TR-stockfish-001/002/003 | ⚠️ Worker/wasm NOT SOURCEABLE; GPL needs legal advice (stockfish GDD Open Question 7) |
| 4 | chess.js 1.4.0 wrapper (checks †, 5-fold and 75-move counting, `free-move`, result in PGN) | TR-chess-rules-001/002 | Checks listed in `chess-rules.md` Open Question 1 |
| 5 | Local storage (IndexedDB, whole-record writes, tab detection, persistent storage, quota, re-fix `max_games`) | TR-local-storage-001 | ⚠️ All NOT SOURCEABLE |
| 6 | Curriculum data format and loading — **written as ADR-0006 (Proposed)**: one JSON per lesson, bundled via generated index, Vitest `content` project; also amends ADR-0002's npm script list | TR-curriculum-001/002 | Vitest 5 sourced; Vite JSON and Node docs read 2026-12-11; closes curriculum Open Questions 5, 11, 13 once Accepted |
| 7 | i18n — **written as ADR-0007 (Proposed)**: in-house `t()`, per-prefix and per-lesson string files, generated key types checked by `tsc`, `Intl.PluralRules` with `other` fallback, `{{`/`}}` escape; amends ADR-0006 scripts (`gen`, `check-dist`) | TR-i18n-001 | MDN and Vite docs read 2026-12-11; Vietnamese plural categories NOT SOURCEABLE (design does not depend on them) |
| 11 | Tuning data and build-time constant checks — **written as ADR-0008 (Proposed)**: `data/tuning/tuning.json` with a section per module, `TuningConfig` injected by `app` as `deps.tuning`, Vitest `tuning` project (structure, code-table ranges, 8 cross-constraints) failing `build` and `build:single`; topic table in `data/mistake-detection/topics.json`; amends ADR-0002/0003/0005/0006 | TR-board-004, TR-mistake-detection-002, TR-consequence-replay-002, TR-mastery-002 | Vitest 5 `--project` and TS 7 JSON typing measured 2026-12-11; 7 keys have no sourced range (ADR-0008 Open Question 1) |

### Should have before the relevant system is built

| # | ADR | Covers | Source status |
|---|---|---|---|
| 8 | Board: pointer/touch handling and animation — **written as ADR-0009 (Proposed)**: Pointer Events on the SVG root, pure model + injected SVG view, rAF animation with an injected clock, reduced motion as 0 ms with events kept; keyboard part of TR-board-002 stays a GAP | TR-board-002/003 | Pointer Events sourced; touch behaviour on tablets, `prefers-reduced-motion` NOT SOURCEABLE (device checklist before Accepted) |
| 9 | Audio (Web Audio, file format, licensed sources) — **written as ADR-0010 (Proposed)**: Web Audio buffers behind an injected `SoundPlayer`, WAV mono 16-bit in `public/audio/`, gestures forwarded for the whole session, provenance rule (sources via `/asset-spec`) | TR-audio-001 | Unlock rules sourced; iPadOS context states, WAV on Safari and decode-before-unlock NOT SOURCEABLE (Verification Required) |
| 10 | Identifiers (`gameId`, `deviceId`) — **merged into ADR-0005** (2026-12-11) | ai-opponent, mistake-log | See ADR-0005 |
| 12 | Screen routing and browser Back — **written as ADR-0011 (Proposed)**: URL never changes, base entry plus at most one history marker, Back asks each screen's `LeaveGuard` first and re-adds the entry only from the Stay tap (amended 2026-12-17: spike run 1 rejected restore-first on real Chrome), `replace` edge table, Forward ignored | TR-home-002 | MDN History pages read 2026-12-17; browser interventions on history entries NOT SOURCEABLE — back-button spike concluded (Stay re-add passed on Chrome desktop; Android Chrome and Safari iPadOS untested, owner accepted the risk) |
| 13 | Mistake-log data export — **written as ADR-0012 (Proposed)**: synchronous pure `buildExport()` in mistake-log, one `FileSaver` built by `app` (Blob, object URL, hidden `<a download>`, revoke after 60 s), file `ichess-mistakelog-<device8>-<YYYYMMDD-HHmm UTC>.json`, pretty JSON, `schemaVersion` 1 | TR-mistake-log-001 (export part) | MDN read 2026-12-17; tablet download behaviour NOT SOURCEABLE (manual check on club devices); a blocked download cannot be detected |

### Can defer

- Open-licence piece set and its licence check: `/art-bible`.
- Layout, touch-target sizes: `/ux-design`. (URL routing is no longer deferred: ADR-0011 decides that the URL never changes.)
- Accounts and sync (Supabase), online play, Elo: Alpha tier.

### Suggested order

ADRs 2 and 3 first, because they carry the highest risk and depend on whether worker and wasm run under Vite 8, which the engine reference cannot answer. A small **spike** (load Stockfish lite in a Worker under Vite 8 and send `uci`) is suggested as evidence before ADRs 2 and 3 are Accepted. It has not been started. Then ADRs 1, 4, 5, 6, 7. ADR 8 before the board is built.

## Architecture Principles

1. **Consequences teach; the engine never leaks into a real game.** The code structure guards Pillars 1 and 5: neither `engine` nor `board` has a hint API, and the `real-play` branch of `ai-opponent` has no path to `analyse`.
2. **Rules and engine are black boxes behind narrow modules.** Only `rules` imports chess.js; only `engine` speaks UCI. Everyone else uses FEN and lowercase UCI.
3. **Calls go down, events go up.** Same-layer imports only along ADR-0001's fixed edge list. The bus is typed and synchronous, and the event catalogue lives in one place.
4. **Nothing unsourced is decided from memory.** Every NOT SOURCEABLE item is verified with evidence (a spike, a document) in its ADR before other systems depend on it.
5. **Failure reduces function; it does not block.** A failed store leaves Home reachable; a failed engine only locks Start game; audio is an optional layer. Content and strings are data checked at build time, never hard-coded.

## Open Questions

| # | Question | Resolve in | Before |
|---|---|---|---|
| 1 | ~~How does Stockfish lite load in a Worker under Vite 8?~~ — resolved by ADR-0002 (worker and wasm in `public/`, classic Worker by URL; `build:single` is an engine-less boot smoke only, §5) and ADR-0003 (spike `prototypes/stockfish-spike/`). Both Proposed | — | — |
| 2 | GPL-3.0 licence and release direction (publish source, own engine, other). Needs legal advice | ADR 3 (project owner) | Other systems depend further on a bundled Stockfish |
| 3 | Stockfish lite performance on the club tablets: not measured | Device measurement, ADR 3 | Pre-Production gate |
| 4 | Storage mechanism, quota, other-tab detection, persistent-storage request — proposed in ADR-0005 (Proposed); quota and `max_games` still unmeasured | ADR 5 | `storage` code |
| 5 | Payloads of `exercise-result` and `check-graded`; final signatures of the four `mistake-detection` calls (pending ai-opponent Open Question 10) | First runner / ai-opponent story | Runner and ai-opponent code |
| 6 | ~~setGame second parameter~~ — resolved 2026-12-10: `instant` in the GDDs is the value of `motion`, not a different signature. No GDD change | — | — |
| 7 | How `gameId` and `deviceId` are generated — proposed in ADR-0005 (Proposed): injected `IdSource`, `crypto.randomUUID()` (secure context only, MDN) with a `getRandomValues` fallback | ADR 5 | ai-opponent code |
| 8 | ~~TS 7 configuration for the worker file~~ — resolved by ADR-0002: no worker source is compiled (third-party script loaded by URL); only the `engine` wrapper is typed (`DOM` lib, `vite/client`). Verify when the wrapper is written | — | — |
| 9 | ~~Slide animation and `prefers-reduced-motion`~~ — resolved by ADR-0009: rAF with an injected clock (not CSS/WAAPI); reduced motion = 0 ms slide that still emits `move-played` and `move-landed` | — | — |
| 10 | `src/` holds pixel-art template sample code; `technical-preferences.md` still says Canvas 2D and lists no allowed libraries. These must match the SVG + DOM decision (`project.yaml` fixed 2026-12-10). `data/config.json` and the dev tweak panel (`src/dev/tune`) are template sample too; ADR-0008 does not use them | Owner approval, then a separate edit | First story |
