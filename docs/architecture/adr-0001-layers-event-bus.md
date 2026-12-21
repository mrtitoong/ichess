# ADR-0001: Layers, event bus and composition root

## Status
Accepted

## Date
2026-12-10

## Last Verified
2026-12-17

## Decision Makers
Project owner; Claude (drafting). Engine validation: `lead-programmer` (2026-12-10: 2 blocking items fixed: payload-only consumers stated, test typing via `tsconfig.test.json` + `@types/node` and the regex rationale; minor notes folded in). TD-ADR skipped (lean mode). Amended 2026-12-17 (`data/` import rule, emitter-side queue note; architecture review 2026-12-17 Conflicts 1 and 2): no reviewer agent run.

## Summary
iChess code is split into four layers (Foundation, Core, Feature, Presentation) in `src/<layer>/<module>/`. Calls go down; Feature-to-Feature calls are limited to a fixed list of six edges; notifications travel up and sideways through one typed, synchronous event bus. A single composition root (`app`) builds every module through `createX(deps)` factories. A Vitest test enforces the import rules.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web: Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5 |
| **Domain** | Core (code architecture) |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM (TS 7 defaults such as `strict` and `types: []`, Vitest 5 config; the decision itself uses only plain TypeScript) |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md` (TS 7, Vitest 5); `docs/architecture/architecture.md` (Layer Map, Module Ownership, Data Flow 2 and 5, API Boundaries/events) |
| **Post-Cutoff APIs Used** | None (plain TypeScript, Node `fs` in one test) |
| **Verification Required** | The import test runs under Vitest 5 with the project's `tests/unit/**` include; `tsc --noEmit` passes with the `EventMap` generics under TS 7 `strict` |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | None |
| **Enables** | ADR-0002 and ADR-0003 (both assume DI factories and the composition root); every module epic |
| **Blocks** | Every story that writes code under `src/` |
| **Ordering Note** | The template sample code in `src/` (architecture Open Question 10) is removed or moved by the first code story, not by this ADR |

## Context

### Problem Statement
Fifteen GDD systems and three infrastructure modules must fit together without cycles, be testable with fakes, and keep the strict ordering the GDDs assume (for example ai-opponent AC 12: write `flagged`, then `takeBack`, then `setGame`, then `beginTurn`). architecture.md set the layers and a synchronous bus, but left three gaps: its principle 3 bans sideways imports while its diagram shows Feature-to-Feature calls; `events` (Foundation) needs payload types owned by higher layers; and there is no rule for nested emits or for how the import rules are enforced.

### Constraints
- Plain TypeScript, no UI framework (owner decision, architecture.md).
- No new dependencies unless an ADR pins them; TS 7 `strict` and `types: []` defaults; `isolatedModules` is on (`tsconfig.json`), so `index.ts` re-exports types with `export type`.
- Every public method unit-testable with dependency injection, no singletons (coding standards).
- Home is the only screen router (home-navigation, TR-home-001).

### Requirements
- No import cycles between modules; the dependency direction is checkable by a test.
- Event delivery order is deterministic and synchronous.
- A throwing listener never breaks the emitter or other listeners.
- `rules`, `engine` and `storage` can be replaced by fakes in tests.

## Decision

### 1. Layers and folders
```
src/
  app/                     composition root (exempt from layer rules)
  foundation/  rules  engine  storage  i18n  events  shared-types
  core/        board  curriculum
  feature/     mistake-detection  consequence-replay  lesson-runner  mastery
               ai-opponent  post-game  mistake-log
  presentation/ home  audio
```
- `shared-types` moves from Core to **Foundation**. It holds types and constants only (event payload types, `MoveFlags`, `Square`, UCI/FEN aliases, annotation roles `threat|safe|idea`, `GameRecord`, `ScanResult` shapes) and imports nothing.
- Each module exposes its public API from `src/<layer>/<module>/index.ts`. Other modules import only that file, never a deeper path.

### 2. Import rules
A module may import:
1. its own files;
2. the `index.ts` of any module in a **lower** layer;
3. `foundation/events` and `foundation/shared-types` from any layer;
4. a same-layer module only along an **allowed edge**:

| From | To | Why (GDD) |
|---|---|---|
| foundation/engine | foundation/rules | validate FEN, `moves`, re-validate moves and PV (ADR-0003) |
| foundation/storage | foundation/i18n | status messages (soft) |
| feature/ai-opponent | feature/mistake-detection | `beginTurn`, `submitMove`, `endGame`, `takeBack`, `scanGame` |
| feature/ai-opponent | feature/consequence-replay | open `coached-move` session |
| feature/lesson-runner | feature/consequence-replay | open `exercise` session |
| feature/post-game | feature/consequence-replay | open `post-game` session (post-game rule 7) |
| feature/post-game | feature/mastery | `getLessonState` |
| feature/mistake-log | feature/mastery | `learnedTimestamps` |

Adding an edge means amending this ADR. The edge list is a DAG; a cycle is never allowed.
**Payload-only consumers (no edge):** `consequence-replay` and `post-game` use mistake-detection *results* but never call it (`consequence-replay.md` Dependencies: "không gọi Phát hiện lỗi trực tiếp"; `post-game-analysis.md` Dependencies: "Không gọi trực tiếp"). They receive results as call arguments or event payloads; the result shapes live in `shared-types`. architecture.md's Consumes column is reworded to say so.
Third-party packages: only `foundation/rules` imports `chess.js`; only `foundation/engine` loads `stockfish` (ADR-0003). `app` may import any module's `index.ts`. Tests are outside these rules.
**Data files (amended 2026-12-17, review Conflict 1).** A specifier that resolves outside `src/` must resolve into `data/` and end in `.json`; anything else (for example `../../package.json`) fails. A `data/` import is allowed only from:
- `src/app/**`, or
- a `generated/` folder (`src/<layer>/<module>/generated/`), meaning files written by `tools/` scripts (ADR-0006 `lessons.generated.ts`, ADR-0007 key and table files).

Two paths are narrower. `data/curriculum/lessons/**` may be imported only from a `generated/` folder, never from `src/app/**`. `data/mistake-detection/topics.json` is imported by nothing under `src/`: it is read at build time by tests and tools only (ADR-0006, ADR-0008). The layer rules still apply to a `generated/` file. The non-lesson i18n tables are imported by `foundation/i18n/generated/` (ADR-0007, amended 2026-12-21).
Everything else between Feature modules (and anything upward) goes through the bus.

### 3. Enforcement
`tests/unit/architecture/layers.test.ts` (Vitest) reads `src/**/*.{ts,js}` from the project root found via `import.meta.dirname` (not the cwd), strips comments, and extracts specifiers from static `import`/`import type`/`export … from`/`export * from`, dynamic `import('…')` (a non-literal specifier fails the test), `import.meta.glob(…)` patterns and `new URL('…', import.meta.url)`; query suffixes (`?raw`, `?worker`) are removed and directory imports resolve to `index.ts`. It resolves relative paths to `<layer>/<module>`, and fails on any import that breaks §2 (wrong direction, unlisted edge, deep import, forbidden package). The allowed-edge table is a constant in that test and must match §2. `import type` counts as an edge.
- **Amended 2026-12-17:** the same scan applies the data-file rule of §2 to every specifier that resolves outside `src/` (static, dynamic, `import.meta.glob`, `new URL`). The `generated/` folder name and the two narrow paths are constants in `layers.test.ts` and must match §2.
- **Why a regex scan, not an AST:** TypeScript 7 ships no JavaScript compiler API (`breaking-changes.md`), so `typescript` cannot parse files from a test; the 5.9.3 fallback would be a second compiler only for this.
- **Typing tests and tools:** one `tsconfig.node.json` (extends the root, `include: ["tests", "tools", "src"]`, `types: ["vite/client", "node"]`) is checked by `tsc --noEmit -p tsconfig.node.json`, right after `tsc --noEmit`, in both `build` and `build:single`. It is the only config for `tests/` and `tools/`; ADR-0003 and ADR-0006 refer to it. This needs **`@types/node` 24.19.4** (exact pin, matching the Node 24 line; owner decision 2026-12-10) as a devDependency (also needed by ADR-0003's `NodeTransport`); it is not installed today.
- **Amended 2026-12-16** (architecture review 2026-12-11, Conflict 2): `tsconfig.test.json` became the single `tsconfig.node.json` above, which also covers `tools/`, and the check runs in both builds.

### 4. Event bus
```ts
// foundation/events
import type { EventMap } from '../shared-types';
interface EventBus {
  emit<K extends keyof EventMap>(type: K, payload: EventMap[K]): void;
  on<K extends keyof EventMap>(type: K, fn: (payload: EventMap[K]) => void): () => void; // returns unsubscribe
}
function createEventBus(deps: { log: (msg: string, err: unknown) => void; maxDepth?: number }): EventBus;
```
- **Synchronous**: `emit` returns after every listener has run, in registration order.
- **Snapshot**: listeners added during an emit do not receive it; a listener **removed** during an emit is skipped if it has not run yet (so a closed session never hears a late event). Registering the same function twice for one event type registers it once.
- **Nested emits are delivered at once (depth-first)**, like a function call. A nesting depth above `maxDepth` (default 16) is logged and that emit is dropped, to catch loops. The depth counter is decremented in `finally`.
- **Errors**: each listener runs in its own `try/catch`; a throw is passed to `log` with the event name and the remaining listeners still run. If a listener returns a thenable, its rejection is also passed to `log` (async listeners are discouraged but cannot leak errors). `log` itself is wrapped, so `emit` never throws.
- **Emitter-side queues (amended 2026-12-17, review Conflict 2).** The bus never defers or reorders: every `emit` is delivered at once, depth-first. A module may hold its own events and call `emit` for them later, in an order it documents. The board does this (ADR-0009 §3: a non-reentrant outbox, model order). Consumers of such a module's events rely on that module's ordering, not on depth-first delivery.
- **Payloads**: defined once in `shared-types` (`EventMap`) with **flat keys** (one key per event; no `'a' | 'b'` keys, which are not valid TypeScript); every payload type is deeply read-only (`readonly` fields, `ReadonlyArray`), since `Readonly<>` is shallow; listeners never mutate them, and consumers read data from the payload, never from the emitter's state.
- One bus instance per app, created by `app` and injected; no global bus.

### 5. Composition root and DI
- `src/app/main.ts` is the only entry module (`index.html` loads it) and the only place that calls `createX(...)` factories.
- Each module exports `createX(deps: XDeps): X`, where `XDeps` names only interfaces of modules it may import (§2), plus the bus, a clock and a logger where needed.
- No module-level mutable state; no I/O at construction. I/O starts only from explicit calls that `app` makes in the init order of architecture.md §Data Flow 5 (`storage.open()`, `engine.load()`, hydrate calls).
- Home is the only module that changes the screen or URL; other modules ask by event or return value.

### Architecture Diagram
```
PRESENTATION   home ─────────────────────────────┐      audio (listens only)
                                                 ▼
FEATURE   ai-opponent ──► mistake-detection    lesson-runner
             │                                   │
             └──────────► consequence-replay ◄───┘ ◄── post-game ──► mastery ◄── mistake-log
CORE      board        curriculum
FOUNDATION rules ◄── engine    storage ──► i18n    events    shared-types
           (every layer may use events and shared-types; app builds everything)
```

### Key Interfaces
`EventBus`, `createEventBus`, `EventMap` (in `shared-types`), the `createX(deps)` factory convention, and the allowed-edge table in §2.

### Implementation Guidelines
- Must import other modules only through their `index.ts`.
- Must never import an upper layer, and must never add a same-layer import that is not in §2.
- Must never create a module instance outside `src/app/`.
- Must never keep module-level mutable state or a global bus.
- Must define every event payload in `shared-types` `EventMap`; must never emit an event not in it.
- Listeners must not throw on purpose to signal anything, and must not mutate payloads.
- Must keep the allowed-edge constant in `layers.test.ts` identical to §2.
- Must import `data/**/*.json` only from `src/app/**` or a `generated/` folder; must never import `data/curriculum/lessons/**` from `app`, nor `data/mistake-detection/topics.json` from anywhere in `src/`.
- A module that queues its own events must state their order in its own ADR and call `bus.emit` once per queued event.

## Alternatives Considered

### Alternative 1: Asynchronous bus (microtask delivery)
- **Pros**: a slow listener cannot block the emitter; no re-entrancy.
- **Cons**: `emit` no longer means "done"; breaks the strict ordering the GDDs assume (ai-opponent AC 12).
- **Rejection Reason**: ordering is a requirement; MVP listeners are light (architecture.md Data Flow 2).

### Alternative 2: DOM `EventTarget` / `CustomEvent`
- **Pros**: built in, no code.
- **Cons**: string-typed, `detail: any`; listener exceptions are reported as global errors, not to our logger; harder to fake in Node tests.
- **Rejection Reason**: a typed bus is a few lines of code and keeps payloads checked.

### Alternative 3: Breadth-first (queued) nested emits
- **Pros**: no recursion.
- **Cons**: a nested event runs after the current one finishes, so the order differs from a plain call chain and from GDD assumptions.
- **Rejection Reason**: owner chose depth-first; the depth limit catches loops. (This concerns the bus; see the emitter-side queue note in §4.)

### Alternative 4: Strict "bus only" between Feature modules
- **Cons**: request/response over events for `submitMove`, opening replay sessions, mastery queries; loses return types; contradicts approved GDDs.
- **Rejection Reason**: six explicit, acyclic edges are simpler and checkable.

### Alternative 5: dependency-cruiser or ESLint for import rules
- **Cons**: new dependencies not in the pinned table; TS 7 compatibility unverified.
- **Rejection Reason**: a small Vitest test covers the rules without a new tool dependency (only `@types/node`, needed anyway). Reconsider if the test grows hard to maintain.

## Consequences

### Positive
- Import direction and allowed edges are checked on every unit test run.
- Every module can be built with fakes; no hidden global state.
- Event order is predictable in tests.

### Negative
- Events of a module with its own outbox (the board) are delivered in outbox order, not depth-first; a listener must not assume a nested board event arrives before the outer one.
- A slow or recursive listener blocks the main thread (accepted; depth limit and light listeners).
- With depth-first delivery, a later listener of event A can see a nested event B (emitted by an earlier listener of A) before it sees A itself. GDD ordering must not assume otherwise.
- `@types/node` becomes a pinned devDependency.
- New cross-feature calls need an ADR amendment.
- The regex-based import test can miss unusual import forms (mitigated by the "index.ts only" rule and code review).

## Risks
- The import test's parser misses a pattern (for example a template-string dynamic import). Mitigation: dynamic imports with non-literal specifiers are themselves a test failure.
- `EventMap` grows into a dumping ground. Mitigation: only cross-module notifications go in it; payload shapes are owned by the emitting module's GDD.
- TS 7 strict generics on `emit`/`on` may need adjustments. Mitigation: verify with `tsc --noEmit` in the first story.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| home-navigation.md | Single screen router for the 7 screens (TR-home-001) | §5: only Home changes the screen or URL |
| ai-opponent.md | AC 12: strict order `flagged` → `takeBack` → `setGame` → `beginTurn` | §4 synchronous, depth-first delivery; direct call edge to mistake-detection |
| feedback-audio.md | Audio only listens (`move-landed`, `exercise-result`, `practice-complete`, `check-graded`) | §4 bus; audio has no imports into features |
| interactive-board.md | Board events `move-played`, `move-landed`, `square-tapped` | `EventMap` in `shared-types`; board emits upward |
| curriculum.md / mistake-detection.md | Topic table read at build time only | Tests are outside the import rules; no runtime import |
| consequence-replay.md | Opened by ai-opponent, lesson-runner and post-game; does not call mistake-detection | Edges in §2; no edge from consequence-replay to mistake-detection |

## Performance Implications
- **CPU**: negligible (function calls); synchronous listeners must stay light.
- **Memory**: one bus, listener arrays.
- **Load Time**: none.
- **Network**: none.

## Migration Plan
1. architecture.md: move `shared-types` to Foundation and `app` out of Foundation (to `src/app/`, outside the layers) in the Layer Map and Module Ownership; reword the Consumes entries "mistake-detection" (post-game) and "mistake-detection results" (consequence-replay) to "payload only"; write `EventMap` with flat keys; reword principle 3 and the "Features talk through the bus" rule to the §2 edge list; fix the dependency diagram (remove `lesson-runner → mistake-detection`, add `post-game → consequence-replay`); fix "per-owner queue" in the engine row (ADR-0003 sync).
2. First code story: install `@types/node` (exact pin), add `tsconfig.node.json`, create the folder skeleton, `events`, `shared-types`, `app/main.ts`, and `layers.test.ts`; remove or move the template sample code in `src/`.

## Validation Criteria
- `layers.test.ts` passes on the skeleton and fails on a planted upward import, an unlisted same-layer import, a deep import, an `import type` upward, and a non-literal dynamic import, a `feature/*` file importing `data/tuning/tuning.json`, `app` importing `data/curriculum/lessons/x.json`, any `src/` file importing `data/mistake-detection/topics.json`, and a `../../package.json` import; it passes on a `generated/` file importing `data/curriculum/lessons/x.json`; it ignores an import written inside a comment.
- `tsc --noEmit -p tsconfig.node.json` passes.
- Bus unit tests: registration order; listener added during emit not called; listener removed during emit skipped; duplicate registration counted once; rejected async listener logged; nested emit delivered before the outer emit continues; depth above the limit logged and dropped; a throwing listener logged while others still run.
- ai-opponent AC 12 passes as an integration test.

## Related
- ADR-0002 (build), ADR-0003 (engine): both rely on DI and the composition root
- `docs/architecture/architecture.md`; `design/gdd/home-navigation.md`, `design/gdd/ai-opponent.md`
