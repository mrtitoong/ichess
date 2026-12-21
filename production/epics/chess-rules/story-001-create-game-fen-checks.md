# Story 001: Create a game and FEN checks, part 1

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-21

## Context

First code in `foundation/rules`: install `chess.js` 1.4.0 (exact pin), create the opaque `Game` handle with wrapper-owned state, and run the first FEN checks the library skips (the † checks) before the library ever sees the input. Every later rules story builds on `create` and the `R<T>` result shape.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0; ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: `rules` is the only importer of chess.js and uses it only for move generation, applying moves, check/mate/stalemate, FEN, SAN and PGN text. The wrapper runs every † check first, owns all game state and returns GDD reject codes through `R<T>`, never throwing.
**ADR Version**: ADR-0004 2026-12-10; ADR-0001 2026-12-17

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: chess.js 1.4.0 is newer than the model's knowledge: take its behaviour only from `node_modules/chess.js/dist/types/chess.d.ts` and probes. The package has `main`/`module`/`types` but no `exports`; resolution under TS 7 `moduleResolution: bundler`, Vite and Vitest was confirmed by `prototypes/chessjs-types-spike/` (2026-12-18). Never import from `prototypes/`.

**Control Manifest Rules (this layer)**:
- Required: pin `chess.js` exactly at 1.4.0; use it only for legal moves, applying a move, `inCheck`, `isCheckmate`, `isStalemate`, FEN text, SAN and PGN text
- Required: run the wrapper's † checks (FEN validation in GDD order) before any library call that accepts input; return codes through `R<T>`; catch every library exception
- Required: export `createRules(deps)` from `src/foundation/rules/index.ts`; instance built only in `src/app/main.ts`
- Forbidden: letting a library exception escape `rules`; writing your own move generator or switching library

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 1: **GIVEN** không truyền FEN, **WHEN** tạo ván, **THEN** ra vị trí chuẩn, Trắng đi trước, có đúng 20 nước hợp lệ, trạng thái `playing`.
- [ ] AC 2 †: **GIVEN** FEN `4k3/8/8/8/8/8/8/R3K1R1 w KQ - 0 1` (ghi quyền nhập thành cánh Vua nhưng h1 trống), **WHEN** tạo ván, **THEN** bị từ chối với mã `fen-castling-mismatch`, và không có ván nào được tạo.
- [ ] AC 3 †: **GIVEN** FEN `4k3/8/8/8/8/8/8/4R1K1 w - - 0 1` (Đen đang bị chiếu nhưng tới lượt Trắng), **WHEN** tạo ván, **THEN** bị từ chối với mã `fen-side-not-to-move-in-check`.
- [ ] AC 4: **GIVEN** lần lượt các FEN `4k3/8/8/8/8/8/8/8 w - - 0 1`; `4k3/8/8/8/8/8/8/3KK3 w - - 0 1`; `P3k3/8/8/8/8/8/8/4K3 w - - 0 1`; `4k3/8/8/8/8/8/8/4K3 w - -`, **WHEN** tạo ván với từng FEN, **THEN** cả 4 đều bị từ chối với mã lần lượt `fen-king-count`, `fen-king-count`, `fen-pawn-on-back-rank`, `fen-fields`.

---

## Implementation Notes

*Derived from ADR-0004 §1-3 and Key Interfaces:*

- Types: `RulesError = { code: RejectCode; detail?: string }`, `R<T> = { ok: true; value: T } | { ok: false; error: RulesError }`; `RejectCode` is the GDD table in kebab-case. Exact method names are settled here (ADR-0004 Key Interfaces is the sketch: `create`, `validateFen`, `legalMoves`, `status`, ...).
- FEN check order (normal mode): `fen-fields` → `fen-bad-placement` → `fen-king-count` → `fen-pawn-on-back-rank` → `fen-side-not-to-move-in-check` → `fen-castling-mismatch` → `fen-ep-mismatch` → `fen-bad-counters`. This story implements through `fen-castling-mismatch`; story 002 adds the last two and the order test.
- Wrapper-owned state in the handle (ADR-0004 §2): start FEN, draw mode, applied UCI moves with flags, position stack, repetition counter, half-move clock, status, result and reason. Fields not used yet may be declared and filled by later stories.
- `create(fen?, { drawMode: 'auto' | 'fide' })`: the draw mode is fixed at creation (no API to change it).
- An exception no wrapper check explains is logged as internal and mapped to `fen-bad-placement`.

---

## Out of Scope

- Story 002: `fen-ep-mismatch`, `fen-bad-counters`, first-failing-check order test
- Story 003: applying moves
- Story 005: game end detected at creation

---

## Files

- `package.json`, `package-lock.json` — `chess.js` 1.4.0 exact (dependencies)
- `src/foundation/rules/types.ts` — created (RejectCode, R<T>, Game handle, Rules)
- `src/foundation/rules/fen-checks.ts` — created († checks through fen-castling-mismatch)
- `src/foundation/rules/rules.ts` — created (`createRules`)
- `src/foundation/rules/index.ts` — modified
- `src/foundation/shared-types/notation.ts` — created (`Fen`, `UciMove`)
- `src/foundation/shared-types/index.ts` — modified
- `tests/unit/rules/create-game.test.ts` — created (12 tests)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **CR-001 Create game + FEN checks** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/create-game.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/rules/create-game.test.ts

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: `production/epics/chess-rules/story-002-fen-checks-part-2.md`, `production/epics/chess-rules/story-003-apply-moves.md`

## Completion Notes
**Completed**: 2026-12-21
**Criteria**: 4/4 passing (none deferred)
**Deviations**: `src/foundation/shared-types/notation.ts` added (`Fen`, `UciMove` aliases belong in shared-types per ADR-0001 §1). Until story 002, a bad counter or ep field that chess.js rejects returns `fen-bad-placement` (logged as internal).
**Test Evidence**: `tests/unit/rules/create-game.test.ts` (12 tests; watched failing with the king-home part of the castling check disabled); unit project 182 passed; build and smoke exit 0.
**Reviewed by**: self review in /dev-story auto-run (owner asked for no-ask flow 2026-12-21)

## Calls beyond the design
- API: `createRules({ log })`, `START_FEN`, `Rules { create, validateFen, legalMoves, status, fen }` · kept 2026-12-21
- Opaque `Game = { readonly [GAME_STATE]: GameData }`; the symbol is not exported from `index.ts` · kept 2026-12-21
- `drawMode` defaults to `'auto'` when no options are passed (GDD MVP default) · kept 2026-12-21
- `freeMove: true` accepted by the type and ignored until the free-move story · kept 2026-12-21
- Side field other than `w`/`b` → `fen-fields`; castling field not `-` or ordered subset of `KQkq` → `fen-castling-mismatch`; consecutive digits or 0/9 in placement → `fen-bad-placement`; fields split on single spaces · kept 2026-12-21
- Castling homes standard only (no Chess960); `fen-side-not-to-move-in-check` uses library `inCheck()` on the turn-flipped placement with `skipValidation` · kept 2026-12-21
- `chess.js` under `dependencies` (ships in the game) · kept 2026-12-21
