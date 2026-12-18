# ADR-0004: Chess rules wrapper over chess.js 1.4.0

## Status
Accepted

## Date
2026-12-10

## Last Verified
2026-12-10 (chess.js 1.4.0 type declarations read and behaviour probed in Node 24; GDD probes of 2026-12-02); 2026-12-18 (spike `prototypes/chessjs-types-spike/`: TS 7.0.2 `bundler` resolution, Vite 8.3.4 ESM build, Vitest 5.0.5 import)

## Decision Makers
Project owner; Claude (drafting). Engine validation: `lead-programmer` (2026-12-10: 1 blocking item fixed, exact `lan` match against spurious promotion pieces; minor notes folded in). TD-ADR skipped (lean mode). **Amended 2026-12-18** (owner, before acceptance): `GameResult` (with `by`, so every external result maps back to its event), `ResultReason` and `ExternalEvent` defined field by field from `chess-rules.md` Core Rule 7 (needed by ADR-0012, review 2026-12-17d); the three Verification Required items confirmed by spike `prototypes/chessjs-types-spike/`; no reviewer agent run.

## Summary
The `rules` module wraps chess.js 1.4.0 and is the only code that imports it. The library is used only for move generation, applying moves, check/checkmate/stalemate, FEN text and SAN; the wrapper does every validation the library skips (the † checks), counts all draw-by-rule conditions itself, runs `free-move` mode, and returns the GDD's fixed rejection codes instead of throwing.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web: TypeScript 7.0.2, Vite 8.3.4, Vitest 5.0.5; library `chess.js` 1.4.0 (BSD-2-Clause) |
| **Domain** | Core (game rules) |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM (TS 7 `moduleResolution: bundler` with a package that has `main`/`module`/`types` but no `exports`; chess.js 1.4.0 is newer than the model's knowledge, so its behaviour is taken only from its `.d.ts` and probes) |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md` (TS 7); `node_modules/chess.js/dist/types/chess.d.ts` (1.4.0); probe results below; `design/gdd/chess-rules.md` (Core Rules, Edge Cases, rejection codes, OQ 1, 6); ADR-0001 |
| **Post-Cutoff APIs Used** | chess.js 1.4.0: `new Chess(fen, { skipValidation })`, `load`, `moves({ square, verbose })`, `move`, `undo`, `fen`, `inCheck`, `isCheckmate`, `isStalemate`, `setHeader`, `pgn` |
| **Verification Required** | Every † check and draw rule as unit tests (GDD ACs); `tsc --noEmit` resolves `chess.js` types under TS 7 `bundler`; Vite resolves the ESM build (`module` field); Vitest 5 imports `chess.js`. These three were NOT SOURCEABLE (the reference is silent on packages without `exports`) and are **confirmed 2026-12-18** by `prototypes/chessjs-types-spike/` (resolved to `dist/types/chess.d.ts`, two negative controls fail as expected; bundle uses the ESM build; Vitest test passes) |

**Probe results (2026-12-10, Node 24, chess.js 1.4.0):** `package.json` has `main` (CJS), `module` (ESM), `types`, no `exports`. `skipValidation` loads a position with no black king and generates moves (`e2` → `e3,e4`). After `1.e4`, `fen()` omits the en-passant square when no capture is possible. `isThreefoldRepetition`, `isDrawByFiftyMoves`, `isInsufficientMaterial` exist; no fivefold or 75-move API. Half-move counter `1.5` is accepted. An illegal `move()` throws; a promotion move object without a piece throws.

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (Accepted 2026-12-18): module layout, `index.ts`-only imports, DI |
| **Enables** | ADR-0003 (engine needs `validateFen`, `moves` validation, legal moves, end kind, move re-validation); every story using `rules` |
| **Blocks** | The `rules` module epic; board, lesson-runner, mistake-detection, consequence-replay, ai-opponent, post-game stories |
| **Ordering Note** | None |

## Context

### Problem Statement
Every system relies on correct chess rules, and the GDD fixes them in detail (rejection codes, draw modes `auto`/`fide`, `free-move`, external events, undo rules). The chosen library skips several checks (GDD Edge Cases †), lacks fivefold and 75-move rules, and its repetition key and insufficient-material definition are not verified against the GDD. The question is how much to trust the library and where the wrapper's own logic sits.

### Constraints
- Only `rules` imports `chess.js` (ADR-0001, architecture principle 2).
- Exchange format is FEN and lowercase UCI (`^[a-h][1-8][a-h][1-8][qrbn]?$`).
- GDD rejection codes are a contract; the first failing check in table order wins.
- Upgrading chess.js reruns the † checks (GDD OQ 6).

### Requirements
- Reject invalid FEN and moves with the GDD code, leaving state unchanged.
- Game end in the GDD's order: checkmate, stalemate, insufficient material, then repetition/move-count by draw mode.
- `fide` mode: `drawClaimable`, claim with reason, automatic fivefold and 75-move.
- `free-move` mode for curriculum exercises; engine export refused for it.
- Independent copies with full history; undo rules per end reason.
- Mistake-detection budget: legal moves once per move, a few PV applies (GDD OQ 2).

## Decision

### 1. Library use
`chess.js` is pinned exactly at `1.4.0` and imported as `import { Chess } from 'chess.js'`. The wrapper uses it **only** for: generating legal moves, applying a move, `inCheck`, `isCheckmate`, `isStalemate`, producing FEN text, converting a move to SAN, and writing PGN text. It never uses the library's `isDraw`, `isThreefoldRepetition`, `isDrawByFiftyMoves`, `isInsufficientMaterial`, `isGameOver`, `loadPgn` or its history as a source of truth.

### 2. Wrapper-owned state
A `Game` is an opaque handle. Inside it the wrapper keeps: start FEN, draw mode, the list of applied UCI moves with their flags, a stack of positions (for undo), a repetition counter keyed by **placement + side to move + castling rights + en-passant square only when a legal en-passant capture exists** (FIDE 9.2), taken from fields 1-4 of the library's `fen()` (probed: it prints the ep square only when a legal capture exists, including the pinned-pawn case; a unit test pins this), the half-move clock, status (`playing`/`ended`/`exercise`), result and reason, and whether the result came from the board or an external event.
- **Copy** rebuilds a new handle from start FEN + draw mode + the move list (no shared objects); in `free-move` the replay repeats the FEN rewrite after every ply. Cost O(plies), fine for games of a few hundred plies.
- **Undo** pops the last move and restores the previous position and counters.

### 3. Validation before the library (the † checks)
In this order, each mapped to its GDD code: field count (`fen-fields`); placement syntax (`fen-bad-placement`); king count (`fen-king-count`); pawns on back rank (`fen-pawn-on-back-rank`); side not to move in check (`fen-side-not-to-move-in-check`); castling rights against king/rook home squares (`fen-castling-mismatch`); en-passant square against the position (`fen-ep-mismatch`); counters by `^\d+$`, half-move ≥ 0, move number ≥ 1 (`fen-bad-counters`). In `free-move`: `fen-fields`, `fen-bad-placement`, `fen-king-count` (more than one king), `fen-pawn-on-back-rank`, `fen-bad-counters`, then `free-opponent-king`, `free-castling-or-ep`, `free-king-attacked` (table order).

**Moves** (GDD table order): `game-over` if the game is `ended`; UCI regex (`move-bad-syntax`); then the move must **exactly match** the `lan` of a legal move from `moves({ verbose: true })` (chess.js 1.4.0 accepts a spurious promotion piece, e.g. `e2e4q` → `e4`, so the library's own `move()` is never the legality test). No exact match → `move-promotion-missing` if a legal move with the same from/to exists and carries a promotion piece, otherwise `move-illegal`. The wrapper records the library's canonical `lan`, never the caller's string.

**Other codes:** `event-not-allowed` for an external event when not `playing`; `draw-not-claimable` for a claim whose stated condition is false or not the claimant's turn; `export-not-standard` for PGN or engine export of an `exercise` game; `undo-nothing` / `undo-not-allowed` per GDD; `draw-mode-locked` cannot occur because the API has no way to change the draw mode after `create`.

Library exceptions are caught; no `rules` call throws for an expected outcome. An exception that no wrapper check explains is logged as an internal error and mapped to `move-illegal` (moves) or `fen-bad-placement` (FEN). The counter regex runs before the library, which silently normalises `1.5` to `1`.

### 4. Game end and draws (wrapper-computed)
After each move and at creation, in GDD order: checkmate (library), stalemate (library), insufficient material by the **GDD set** (K v K; K + one knight or bishop v K; only kings and bishops, all bishops on one square colour), then by draw mode: `auto`: threefold then fifty-move (100 half-moves) end the game; `fide`: fivefold then seventy-five-move (150) end it, while threefold or fifty-move set `drawClaimable`. Claims, resign, timeout and agreement are external events handled per GDD Core Rule 7, including the reduced `timeout-vs-insufficient` set.

### 5. `free-move` mode
Created with `skipValidation` after the wrapper's own `free-*` checks. After each learner move the wrapper rewrites the FEN so the learner is to move again with castling and en-passant `-`, and reloads it with `skipValidation`. No game-end checks; history holds learner moves only; PGN and engine export return `export-not-standard`. `load` clears the library's history, so in this mode SAN, history, undo and copy come from wrapper state only (the `san` returned by each `move()` is kept).

### 6. Exports
- FEN at any time (library text; ep square as the library prints it).
- PGN: replayed into a fresh `Chess(startFen)`, headers Event, Date, White, Black, Result set by the wrapper from its own result; for a non-standard start the library adds `SetUp "1"` and `FEN` itself (probed), and the wrapper asserts they are present.
- Engine export: `{ fen, moves }` where `fen` is the position right after the last capture or pawn move (or the start) and `moves` the UCI moves since (GDD Core Rule 9).

### Key Interfaces
```ts
type RulesError = { code: RejectCode; detail?: string };       // RejectCode = the GDD table, kebab-case
type R<T> = { ok: true; value: T } | { ok: false; error: RulesError };
// Amended 2026-12-18: result and external-event shapes, from chess-rules.md Core Rule 7.
type ResultReason = 'checkmate' | 'resign' | 'timeout' | 'stalemate' | 'insufficient-material'
  | 'threefold' | 'fifty-move' | 'fivefold' | 'seventy-five-move' | 'agreement' | 'timeout-vs-insufficient';
interface GameResult {
  winner: 'w' | 'b' | 'draw';
  reason: ResultReason;
  external: boolean;   // true = ended by an event sent from outside (resign, timeout, agreement, claim); such a game cannot be undone (Rule 7)
  by?: 'w' | 'b';      // the side that sent the external event (resigned, ran out of time, claimed); absent for agreement and board results
}
type ExternalEvent =
  | { kind: 'resign'; side: 'w' | 'b' }                                    // side = the side that resigns
  | { kind: 'timeout'; side: 'w' | 'b' }                                   // side = the side that ran out of time
  | { kind: 'agreement' }
  | { kind: 'claim'; side: 'w' | 'b'; reason: 'threefold' | 'fifty-move' };  // `fide` only; rejected draw-not-claimable otherwise
interface Rules {
  create(fen?: string, opts?: { drawMode: 'auto' | 'fide'; freeMove?: boolean }): R<Game>;
  validateFen(fen: string): R<true>;
  legalMoves(g: Game, from?: Square): UciMove[];
  apply(g: Game, uci: string): R<AppliedMove>;        // uci, san, captured, check, castle, promotion
  undo(g: Game): R<true>;                              // undo-nothing | undo-not-allowed
  copy(g: Game): Game;
  status(g: Game): { state: 'playing'|'ended'|'exercise'; turn: 'w'|'b'; check: boolean;
                     result?: GameResult; drawClaimable?: 'threefold'|'fifty-move' };
  external(g: Game, ev: ExternalEvent): R<GameResult>; // resign | timeout | agreement | claim
  pieceAt(g: Game, sq: Square): Piece | null;
  fen(g: Game): string;
  pgn(g: Game, headers: PgnHeaders): R<string>;
  engineExport(g: Game): R<{ fen: string; moves: UciMove[] }>;
  toSan(g: Game, uci: string): R<string>;
}
```
This replaces the sketch in architecture.md §API Boundaries/rules (`takeBack(g, toPly)` becomes repeated `undo`; `validateFen` returns a code, not a boolean). Exact names are settled in the first `rules` story; the codes and behaviours are not.

### Implementation Guidelines
- Only `foundation/rules` may import `chess.js`.
- Must run the wrapper's checks before any library call that accepts input.
- Must never read draw or game-over state from the library except checkmate and stalemate.
- Must never let the library choose a promotion piece, and must accept a move only on an exact `lan` match.
- Must return GDD codes; must never let a library exception escape.
- Must keep the repetition key per FIDE 9.2 (ep only when a legal capture exists).
- Every † check and every draw rule has a unit test; upgrading chess.js reruns them.

## Alternatives Considered

### Alternative 1: Trust the library for draws in `auto`, own counters only for `fide`
- **Pros**: less code for MVP (all MVP games are `auto`).
- **Cons**: two code paths; depends on unverified library details (repetition key, insufficient-material set); rewritten when Alpha uses `fide`.
- **Rejection Reason**: owner chose one wrapper-owned implementation.

### Alternative 2: Write move generation ourselves
- **Pros**: no dependency; full control.
- **Cons**: large, error-prone, and the riskiest part to get right; slows MVP.
- **Rejection Reason**: chess.js generates moves correctly for the probed cases; the wrapper covers what it skips.

### Alternative 3: A different chess library
- **Rejection Reason**: chess.js 1.4.0 was already checked against the GDD (2026-12-02); no other library has been evaluated, and switching would repeat that work without a known gain.

## Consequences

### Positive
- One place owns every rule decision; the library can be replaced behind the same API.
- Draw rules behave the same in `auto` and `fide`, tested independently of the library.
- Callers get stable codes, never exceptions.

### Negative
- More wrapper code: validation, counters, end order, free-move FEN rewriting.
- Copy by replay costs O(plies) per copy (acceptable at game sizes).
- The repetition key and insufficient-material logic are ours to maintain.

## Risks
- A library change in a later version breaks a probed behaviour. Mitigation: exact pin; † tests rerun on upgrade (GDD OQ 6).
- TS 7 does not resolve `chess.js` types without `exports`. Mitigation: verify `tsc --noEmit` in the first story; fallback is a local declaration file.
- Free-move FEN rewriting interacts with the library's own en-passant handling (GDD AC 39). Mitigation: AC 39 as a unit test.
- Performance of legal-move generation on tablets is unmeasured (mistake-detection budget ≤ 50 ms estimated). Mitigation: measure with the engine on a tablet (ADR-0003 open item).
- Licence: chess.js is BSD-2-Clause, which asks that its copyright notice and licence text be kept in distributions. Mitigation: include its licence text with releases (release checklist).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| chess-rules.md | Core Rule 1: FEN validation with codes, ended FEN still creates a game | §3, §4 |
| chess-rules.md | Core Rule 2, 8: UCI only, promotion piece required | §3 |
| chess-rules.md | Core Rule 4: independent copies with history; undo | §2 |
| chess-rules.md | Core Rules 5-7: end order, draw modes, external events, undo limits | §4, §2 |
| chess-rules.md | Core Rule 9: FEN, PGN with SetUp/FEN, engine export | §6 |
| chess-rules.md | Core Rules 10-12: `free-move` | §5 |
| chess-rules.md | Edge Cases † and OQ 1 | §3, §4, this ADR |
| stockfish-integration.md | Inputs validated by rules; moves and PV re-validated | `validateFen`, `apply` on a copy, `engineExport` |

## Performance Implications
- **CPU**: one legal-move generation per learner move plus a few applies; copies replay the game.
- **Memory**: per game a position stack and a repetition map (hundreds of entries at most).
- **Load Time**: chess.js ESM bundle, small.
- **Network**: none.

## Migration Plan
architecture.md §API Boundaries/rules updated to the interface above (owner approval). No code exists.

## Validation Criteria
- All `chess-rules.md` acceptance criteria pass as unit tests, including AC 39.
- A test asserts each rejection code and the first-failing-check order, including `e2e4q` → `move-illegal`, `a7a8` (promotion square) → `move-promotion-missing`, and `e1h1` → `move-illegal`.
- `tsc --noEmit` passes importing `chess.js` under TS 7.
- `layers.test.ts` (ADR-0001) shows `chess.js` imported only by `foundation/rules`.

## Related
- ADR-0001 (layers): depends on · ADR-0003 (engine): enables
- `design/gdd/chess-rules.md`, `docs/architecture/architecture.md`
