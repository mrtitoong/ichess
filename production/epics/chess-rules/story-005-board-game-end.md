# Story 005: Game end on the board

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-22

## Context

After each move and at creation the wrapper decides whether the game ended: checkmate and stalemate from the library, insufficient material from the GDD's own set (never the library's).

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: Game-end order: checkmate (library), stalemate (library), insufficient material by the GDD set (K v K; K + one knight or bishop v K; only kings and bishops, all bishops on one colour), then draw-mode rules (stories 006-007).
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Only `isCheckmate` and `isStalemate` are read from the library.

**Control Manifest Rules (this layer)**:
- Required: compute draws in the wrapper
- Forbidden: reading `isDraw`, `isInsufficientMaterial`, `isGameOver` from chess.js

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 10: **GIVEN** vị trí chuẩn, **WHEN** đi `f2f3 e7e5 g2g4 d8h4`, **THEN** ván `ended`, Đen thắng, lý do `checkmate`. Nước gửi tiếp theo bị từ chối với mã `game-over`. **WHEN** lùi 1 nước, **THEN** ván trở lại `playing` và kết quả bị xóa.
- [ ] AC 11: **GIVEN** `7k/4Q3/6K1/8/8/8/8/8 w - - 0 1`, **WHEN** đi `e7f7`, **THEN** hòa, lý do `stalemate`.
- [ ] AC 12: **GIVEN** `4k3/8/8/8/8/8/3q4/4K3 w - - 0 1`, **WHEN** đi `e1d2`, **THEN** hòa, lý do `insufficient-material`. **GIVEN** `4k3/8/8/8/8/8/8/1NN1K3 w - - 0 1`, **WHEN** đi `b1a3`, **THEN** ván vẫn `playing`.
- [ ] AC 35: **GIVEN** FEN `7k/5Q2/6K1/8/8/8/8/8 b - - 0 1`, **WHEN** tạo ván, **THEN** ván vào thẳng `ended`, hòa, lý do `stalemate`; truy vấn kết quả trả đúng như vậy; lùi nước bị từ chối `undo-nothing`. **GIVEN** FEN `7k/6Q1/6K1/8/8/8/8/8 b - - 0 1`, **THEN** `ended`, Trắng thắng, `checkmate`.

---

## Implementation Notes

*Derived from ADR-0004 §4 and Key Interfaces:*

- `status(g)` returns `{ state, turn, check, result?, drawClaimable? }`; `GameResult = { winner, reason, external, by? }` with `ResultReason` from ADR-0004.
- Board results set `external: false` and are undoable (undo clears the result).

---

## Out of Scope

- Story 006-007: repetition and move-count draws
- Story 008: external events

---

## Files

- `src/foundation/rules/game-end.ts` (new)
- `src/foundation/rules/apply.ts` (markBoardEnd after each move)
- `src/foundation/rules/rules.ts` (create, status, undo)
- `src/foundation/rules/types.ts` (GameResult.external)
- `tests/unit/rules/game-end.test.ts` (new, 15 tests)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-005 Game end on the board** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/game-end.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/rules/game-end.test.ts

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-003-apply-moves.md`
- Unlocks: `production/epics/chess-rules/story-006-draw-rules.md`, `production/epics/chess-rules/story-008-external-events.md`, `production/epics/chess-rules/story-009-exports.md`

## Completion Notes
**Completed**: 2026-12-22
**Criteria**: 4/4 passing (AC 10, 11, 12, 35; none deferred)
**Deviations**: None
**Test Evidence**: tests/unit/rules/game-end.test.ts (15 tests; full suite 282 passing, tsc exit 0, smoke exit 0)
**Reviewed by**: /code-review (you said you ran it; not verified here) — session review: no required changes, suggestions 1-3 applied, engine helper not run

## Calls beyond the design
- GameResult gets a required `external: boolean` (false for board results); `by?` left to CR-008 (`src/foundation/rules/types.ts`) · kept 2026-12-22
- Undo clears the ended state only for board results; story 008 must refuse undo before popping an external result (`src/foundation/rules/rules.ts`) · kept 2026-12-22
- Bishop square colour by file+rank parity for the K+B v K+B case (`src/foundation/rules/game-end.ts`) · kept 2026-12-22
