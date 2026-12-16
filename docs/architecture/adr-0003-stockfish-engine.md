# ADR-0003: Stockfish engine: packaging, worker protocol and licence status

## Status
Proposed

## Date
2026-12-10

## Last Verified
2026-12-10 (spike `prototypes/stockfish-spike/`: browser Worker on Vite 8.3.4, plus Node 24 probe)

## Decision Makers
Project owner; Claude (drafting). Engine validation: `lead-programmer` (2026-12-10: 3 blocking items fixed: restarting→failed, play timeout/illegal fallback, CommonJS loading under ESM; minor notes folded in). TD-ADR skipped (lean mode). Licence direction: project owner, pending legal advice (not decided here).

## Summary
The `engine` module runs Stockfish 19.0.1 lite-single in one Web Worker behind a narrow `Engine` API (`play`, `analyse`, `levels`, `state`, `cancel`). The module owns UCI, a single FIFO queue with per-owner supersede, the load/crash state machine and the weakening layer, all over an injected transport so it is tested without a browser. The GPL-3.0 release direction stays an open decision that must be settled before any release outside club-internal use.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web: Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5; library `stockfish` 19.0.1 (lite-single) |
| **Domain** | Core (AI engine integration) |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH (Vite 8 / TS 7 / Vitest 5 post-cutoff; Worker + wasm behaviour not covered by the engine reference) |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md`, `deprecated-apis.md`; ADR-0002; `prototypes/stockfish-spike/README.md` (incl. Node addendum); `node_modules/stockfish/README.md` (19.0.1); `design/gdd/stockfish-integration.md` |
| **Post-Cutoff APIs Used** | None beyond ADR-0002 (Worker by URL, `import.meta.env.BASE_URL`); Web Worker, `postMessage` and UCI are long-standing |
| **Verification Required** | Crash surfacing as a Worker `error` event in the browser; Vitest 5 running the Node transport; exact UCI command sequence and score sign in [Int] tests; club tablet timing (GDD OQ 2) |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002 (Proposed): file layout and worker URL rule. ADR-0004 (Proposed), chess.js `rules` wrapper: `validateFen`, legal moves, move and PV re-validation |
| **Enables** | Stories for ai-opponent, mistake-detection, consequence-replay (exercise without refutation), lesson-runner `play-to-goal` |
| **Blocks** | The `engine` module epic and every story above that calls it |
| **Ordering Note** | The licence decision (Open Decision below) does not block MVP code for club-internal use; it blocks any wider release |

## Context

### Problem Statement
Five systems need a chess engine (bot moves, punishing replies, mistake checks). The GDD fixes the behaviour (Core Rules 1-11, States, Edge Cases); what is missing is how the code is structured, how one worker that only speaks UCI text is shared safely by many callers, how crashes and cancellations are handled, how it is tested without a browser, and where the licence question stands.

### Constraints
- One worker, lite-single, no COOP/COEP (GDD Core Rule 1; ADR-0002).
- Only `engine` speaks UCI; callers use FEN and lowercase UCI moves (architecture principle 2).
- No hint API (Pillar 5): nothing in `engine` exposes analysis to a real game.
- Tests must be deterministic: the weakening layer's randomness is injected; engine Skill stays 20.
- Stockfish 19.0.1 is GPL-3.0. Its obligations for this app are a legal question (GDD OQ 7); nothing here concludes it.

### Requirements
- `play` never fails on timeout; `analyse` returns `truncated` instead of failing when the time cap hits.
- Same FEN and parameters give the same result on any machine that reaches depth (hash cleared per request).
- New request from the same owner cancels the old one; late results never reach another request.
- Load timeout, one crash restart per session, then `failed` with `engine-unavailable` for everything pending.

## Decision

### 1. Package and files
`stockfish` is pinned exactly at `19.0.1` in the root `package.json`. Only `bin/stockfish-19-lite-single.{js,wasm}` ship, copied per ADR-0002. Upgrading the version reruns every GDD [Int] criterion (GDD OQ 6).

### 2. Module shape
```
callers ──► Engine (public API) ──► EngineCore
                                     ├─ state machine (unloaded/loading/ready/searching/stopping/restarting/failed)
                                     ├─ FIFO queue + owner supersede + request ids
                                     ├─ UCI writer/parser, score → White POV (F1)
                                     ├─ weakening layer for play (F2, F3), rng passed per play request
                                     ├─ rules (injected): validateFen, legal moves, re-validate move and PV
                                     └─ EngineTransport (injected)
                                          ├─ WorkerTransport  (browser: new Worker(url), url injected)
                                          └─ NodeTransport    (tests only: require('stockfish')('lite-single'))
```
`EngineCore` takes by injection: a transport factory, a clock (timers), `rules` (needs: validate FEN, validate and apply `moves`, legal moves, game-end kind, check one move, truncate a PV at the first illegal move; exact names in ADR 4), the level table and constants (`analysis_depth`, `analysis_time_cap_ms`, `play_time_cap_ms`, `engine_load_timeout_ms`, `engine_restart_max`, read from data, never hard-coded; **amended 2026-12-11:** the file is `data/tuning/tuning.json`, section `engine` (constants plus `levels`), passed in as `deps.tuning`, ADR-0008).

### 3. Transport contract
```ts
interface EngineTransport {
  send(line: string): void;              // one UCI command
  onLine(cb: (line: string) => void): void;
  onCrash(cb: (reason: string) => void): void;
  terminate(): void;
}
type TransportFactory = () => EngineTransport;   // called again on restart
```
- `WorkerTransport`: `postMessage(line)`; `onmessage` → lines; Worker `error` / `messageerror` → crash.
- `NodeTransport`: uses the package's Node API, loaded with `createRequire(import.meta.url)` from `node:module` (the project is `"type": "module"` and `stockfish` is CommonJS with no types; a bare `require` in a Vitest file is not relied on). A local `declare module 'stockfish'` gives it types. **Every `send` is deferred out of the engine callback** (`setImmediate`). Sending inside the callback crashed the wasm in the Node probe (spike README addendum). Tests call `terminate()` in teardown, and never use fake timers around `NodeTransport`.

### 4. Public API (amends architecture.md §API Boundaries/engine)
```ts
type Owner = string;
type EngineState = 'unloaded'|'loading'|'ready'|'searching'|'stopping'|'restarting'|'failed';
type Score = { cp: number } | { mate: number };        // White's point of view
type EngineError =
  | { error: 'cancelled' | 'engine-unavailable' | 'unknown-level' | 'illegal-engine-move' | 'invalid-fen' }
  | { error: 'no-move'; reason: string };               // checkmate | stalemate | draw kind from rules
type EngineResult<T> = { ok: true; value: T } | ({ ok: false } & EngineError);
interface Engine {
  play(req: { fen: string; moves?: string[]; level: string; owner: Owner; rng: () => number }):
    Promise<EngineResult<{ uci: string; truncated: boolean }>>;
  analyse(req: { fen: string; moves?: string[]; k?: number; owner: Owner }):
    Promise<EngineResult<{ lines: { uci: string; score: Score | null; pv: string[] }[]; depth: number; truncated: boolean }>>;
  levels(): string[];
  state(): EngineState;
  cancel(owner: Owner): void;
}
```
Changes from architecture.md: adds `invalid-fen`; `no-move` carries `reason`; `score` may be `null` (time cap before any scored `info`); `play` returns `truncated`. **No `evaluate`**: the GDD lists it as a shorthand for `analyse` k=1, and no system calls it.

### 5. Queue and correlation
- **One FIFO queue shared by all owners**; one search at a time (GDD Core Rule 8). Not a queue per owner.
- Each request gets an id. A new request from an owner removes that owner's queued request, or, if it is running, sends `stop` and enters `stopping`. The old request resolves at once with `cancelled`.
- In `stopping`, the next `bestmove` belongs to the stopped search and is dropped; the next request is sent only after it arrives.
- Requests are validated before queueing: `invalid-fen` (bad FEN or an illegal move in `moves`) / `no-move` / `unknown-level` resolve immediately without touching the worker.
- Two kinds of `stop` are kept apart: a **cap stop** (time cap of the running request): its `bestmove` belongs to the current request; a **cancel stop**: its `bestmove` is dropped. Cancelling clears the cap timer.
- Output lines are keyed by the `multipv` index; the latest scored `info` per index wins. When truncated, `depth` is the lowest depth reached across the returned lines.

### 6. Per-request UCI sequence
At load: `uci` → `uciok`, `setoption name Skill Level value 20`, `isready` → `readyok`.
Per request: `ucinewgame`, `setoption name MultiPV value <k or N>`, `isready` → `readyok`, `position fen <F> [moves …]`, `go depth <D>`. A clock timer at the cap sends a cap stop and marks `truncated` if the reached depth < D. The exact sequence is fixed by the first [Int] tests, not by this text alone. Not sourced and to settle in those tests: command order, MultiPV larger than the number of legal moves, mate sign, `lowerbound`/`upperbound` tokens, `stop` on an idle engine, `position fen … moves …`.

**Result selection (GDD Edge Cases):**
- `analyse`: each returned move and its PV are re-validated; an illegal move fails the request with `illegal-engine-move` (logged); a PV is cut at its first illegal move. Fewer legal moves than k → `N_eff` lines. Time cap before any scored line → move with `score: null`, `truncated: true`.
- `play`: candidates come from the scored MultiPV lines (`N_eff`); F3 picks among them; an illegal pick is replaced by the next valid candidate **in the same list** (never a new search). On time cap: use the scored lines as `N_eff`; if none, the engine's `bestmove`; if none or illegal, the first legal move from `rules`. `play` never fails on timeout; result carries `truncated: true`. Fails only if no candidate in the list is legal and there is no fallback.

### 7. Load, crash and restart
- The composition root starts loading at app start (init order in architecture.md); state `loading`; a load error, a crash, or timer `engine_load_timeout_ms` → `failed` (never a restart from `loading`).
- A transport crash during `searching`/`stopping` fails the running request with `engine-unavailable`, terminates the transport, and, if restarts remain (`engine_restart_max`, per page load), creates a new one via the factory (`restarting`); queued requests are kept. `restarting` → `ready` on `readyok`; `restarting` → `failed` on a load error, a crash, or `engine_load_timeout_ms`. Otherwise (no restarts left) `failed`, and all queued requests fail with `engine-unavailable`.
- A crash while `ready` (no search running): restart if restarts remain (counts toward `engine_restart_max`), no request fails; otherwise `failed`. Decided by the project owner 2026-12-10; added to the GDD States table.
- Promise rejections are never used for expected outcomes; every result is an `EngineResult`.

### 8. Licence status: Open Decision (not decided here)
Stockfish is GPL-3.0. Whether and how the app can be released beyond club-internal use, and what must ship alongside it, is **not decided** and needs legal advice (GDD OQ 7). The directions already listed in the GDD (publish the app's source, write or adopt a differently licensed engine, other) are recorded only as candidates. This ADR does not claim any of them satisfies the licence.
Architectural consequence: the engine stays replaceable behind `Engine` + `EngineTransport`; nothing outside `engine` may depend on Stockfish specifics (UCI, option names, score quirks).
Gate: **no release outside club-internal use until the owner records the licence decision** (an amendment to this ADR or a new ADR).

### Key Interfaces
`Engine`, `EngineTransport`, `TransportFactory`, `Score`, `EngineResult`, `EngineState` as above.

### Implementation Guidelines
- Only `engine` may create the worker, send UCI or parse engine output.
- Must never add a hint/analysis path reachable from `ai-opponent` real play (Pillar 5).
- Must run engine Skill 20 always; weakening only in the injected-rng layer.
- Must send `ucinewgame` before every request.
- Must re-validate every returned move and truncate PV at the first illegal move via `rules`.
- Must resolve every request exactly once; late lines for a cancelled id are dropped.
- Must read all limits and the level table from data: `data/tuning/tuning.json`, section `engine`, injected as `deps.tuning` (ADR-0008); never import the file from the module.
- A Node transport must defer every command out of the engine callback.
- Must not import anything from `prototypes/`.
- Tests: type-checked by `tsconfig.node.json` (ADR-0001; `types: ["vite/client", "node"]`, TS 7 defaults to `types: []`); the Vitest config limits `include`/`dir` so `prototypes/` is never collected; `.vitest/` is git-ignored; every `expect(...).resolves` is awaited.

## Alternatives Considered

### Alternative 1: One worker per owner
- **Description**: each calling system gets its own engine worker.
- **Pros**: no cross-owner queueing.
- **Cons**: 1.8 MB wasm instantiated several times; memory on tablets; contradicts GDD Core Rule 1.
- **Rejection Reason**: GDD fixes one engine, one worker; queue wait is already handled by ai-opponent Core Rule 5 (GDD OQ 9).

### Alternative 2: A queue per owner with round-robin
- **Description**: as architecture.md's wording "per-owner queue" could suggest.
- **Pros**: fairness between owners.
- **Cons**: changes GDD behaviour; adds a scheduling rule nobody asked for.
- **Rejection Reason**: GDD Core Rule 8 is a single FIFO with supersede; architecture.md's phrase is corrected to match.

### Alternative 3: Use an engine wrapper library instead of own UCI code
- **Description**: adopt a third-party UCI client.
- **Pros**: less parsing code.
- **Cons**: unverified dependency for a small, well-specified protocol; still needs our queue, supersede and crash rules.
- **Rejection Reason**: the GDD rules are specific; own code is small and fully testable through the transport.

### Alternative 4: Stockfish's own Skill Level / UCI_Elo for weakening
- **Rejection Reason**: GDD Core Rule 7: lower Skill uses Stockfish's internal random source with no seed, so tests cannot repeat. `UCI_Elo` stays an option for post-MVP levels.

## Consequences

### Positive
- All engine behaviour is unit-testable with a fake transport and fake clock; [Int] tests run the real engine in Node.
- The engine can be swapped (licence or performance) without touching callers.
- One place owns every engine failure mode.

### Negative
- Own UCI parsing and state machine code to maintain.
- A single shared queue means a post-game scan can delay other engine work (accepted in GDD OQ 9).
- Wider release is blocked until the licence decision is recorded.

## Risks
- A wasm abort in the browser may not surface as a Worker `error` event, leaving a search hanging. Mitigation: verify in an e2e test; if it does not surface, add a watchdog (amend this ADR).
- Vitest 5 may not run the Node transport cleanly (worker pools, wasm, CommonJS). Mitigation: the **first engine story** is a smoke test of the real engine under Vitest (load, `readyok`, one `go depth`); the probe already ran in plain Node; if Vitest fails, [Int] tests run as a plain Node script or via Playwright.
- Tablet timings unknown (GDD OQ 2). Mitigation: measure before the MVP lock; limits are data.
- Licence: see Open Decision. Mitigation: release gate above.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| stockfish-integration.md | Core Rule 1: one engine, one worker, loaded at app start | §2, §7; files per ADR-0002 |
| stockfish-integration.md | Core Rules 2-3: FEN + optional `moves`, rules-validated input, no raw UCI from callers | §4 API, §5 pre-validation |
| stockfish-integration.md | Core Rules 4-5: `analyse`, `play`, budgets, `truncated`, `ucinewgame` per request | §4, §6 (`evaluate` dropped, see GDD sync) |
| stockfish-integration.md | Core Rule 6, F1: White POV scores | §2 parser |
| stockfish-integration.md | Core Rule 7, F2-F3: weakening layer, injected rng, Skill 20 | §2, guidelines |
| stockfish-integration.md | Core Rule 8: FIFO, owner supersede, `cancelled` | §5 |
| stockfish-integration.md | Core Rules 9-11: re-validation, `no-move`, `unknown-level` | §4, §5 |
| stockfish-integration.md | States and Transitions; load timeout; restart max | §7 |
| stockfish-integration.md | OQ 7: GPL needs legal advice | §8 Open Decision + release gate |
| ai-opponent.md | Core Rule 5: `play` sent only after the in-game check returns | Single FIFO; no priority logic needed |

## Performance Implications
- **CPU**: off main thread; desktop depth 14 ≈ 150-800 ms depending on position (spike).
- **Memory**: one wasm instance; not measured.
- **Load Time**: background load at app start; desktop `readyok` ≈ 160 ms (browser), ≈ 240-290 ms (Node).
- **Network**: none beyond ADR-0002's files.

## Migration Plan
No engine code exists. architecture.md §Data Flow 3 ("per-owner queue") and §API Boundaries/engine are updated to match §4-5 when this ADR is written (owner approval).

## Validation Criteria
- First engine story: real engine smoke test under Vitest 5 passes.
- All GDD [Unit] criteria pass with a fake transport and fake clock.
- GDD [Int] criteria pass against the real engine via `NodeTransport` (AC 13/14 rewritten to `analyse` k=1).
- E2E: engine reaches `ready` in a served build (ADR-0002); a forced worker crash leads to `restarting` then `ready`, a second crash to `failed`.
- A real-play ai-opponent game sends only `play` (ai-opponent AC 15).

## Related
- ADR-0002 (build, packaging, release): depends on
- ADR-0004 (chess.js `rules` wrapper): depends on
- `design/gdd/stockfish-integration.md`, `design/gdd/ai-opponent.md`, `docs/architecture/architecture.md`
- `prototypes/stockfish-spike/README.md`
