# Story 011: free-move mode, edge cases

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-24

## Context

The `free-move` cases that broke during review: a position with no legal move, undo and export refusal on wrapper-only history, and a chess.js 1.4.0 bug where simply flipping the turn after a double pawn push leaves an en-passant square that lets the learner capture their own pawn.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-002`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: In `free-move` the wrapper rewrites the FEN after every move with castling and ep `-`; SAN, history, undo and copy come from wrapper state; PGN and engine export return `export-not-standard`; FEN export works.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Reproduced 2026-12-03: chess.js 1.4.0 sets ep square `d3` and allows `c2d3` capturing the white d4 pawn if only the turn is flipped (AC 39).

**Control Manifest Rules (this layer)**:
- Required: in `free-move`, use wrapper state only for SAN, history, undo and copy; PGN and engine export return `export-not-standard`
- Forbidden: reading history from the library

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 25 [Unit]: **GIVEN** `free-move` với `8/8/8/8/8/p7/P7/8 w - - 0 1`, **WHEN** hỏi nước hợp lệ, **THEN** báo 0 nước và trạng thái vẫn `exercise`.
- [ ] AC 26: **GIVEN** bài `free-move` ở AC 22 sau 2 nước, **WHEN** lùi 1 nước, **THEN** lịch sử là [`a1a5`]. **WHEN** xuất PGN, **THEN** bị từ chối `export-not-standard`. **WHEN** xuất FEN, **THEN** thành công.
- [ ] AC 39 †: **GIVEN** `free-move` với `8/8/8/8/4p3/8/2PP4/8 w - - 0 1`, **WHEN** đi `d2d4`, **THEN** FEN sau nước có quyền nhập thành `-` và ô bắt tốt qua đường `-`, lượt vẫn thuộc Trắng, nước hợp lệ đúng bằng {`c2c3`, `c2c4`, `d4d5`}: không có `c2d3`, Tốt trắng ở d4 vẫn còn.

---

## Implementation Notes

*Derived from ADR-0004 §5, §6:*

- The FEN rewrite must clear the ep field before reload; that is what prevents the AC 39 bug.
- The [Build] half of AC 25 (a `free-move` lesson whose start has no legal move fails the build) belongs to the curriculum epic's content checks (ADR-0006).

---

## Out of Scope

- Curriculum epic: AC 25 [Build], AC 28 [Build]

---

## Files

- `src/foundation/rules/rules.ts` (undo in an exercise, from wrapper state)
- `src/foundation/rules/apply.ts` (guarded restore in the catch block, follow-up from story 010)
- `src/foundation/rules/types.ts` (undo doc comment)
- `tests/unit/rules/free-move-edge-cases.test.ts` (new)

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-011 free-move mode, edge cases** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/free-move-edge-cases.test.ts` — must exist and pass

**Status**: [x] Created, passing 2026-12-24

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-010-free-move-create-and-moves.md`
- Unlocks: None

---

## Completion Notes
**Completed**: 2026-12-24
**Criteria**: 3/3 passing (AC 25, 26, 39)
**Deviations**: ADVISORY: when chess.js fails a second time while a failed move is being restored, the library position may not match the wrapper history (`apply.ts`). Reachable only by injected fault; accepted and stated in the test.
**Test Evidence**: `tests/unit/rules/free-move-edge-cases.test.ts` (unit suite 402/402 passed; `npm run smoke` and `npm run build` passed)
**Reviewed by**: /code-review run in the same session with a separate lead-programmer reviewer (APPROVED WITH SUGGESTIONS; the rollback fix made afterwards was not re-reviewed)

## Calls beyond the design
Kept under the owner's standing auto-run instruction (2026-12-21), not asked one by one.
- A library failure during undo in an exercise refuses `undo-nothing`, as in a standard game (`rules.ts`) · kept 2026-12-24
- A move refused by a library fault is fully removed from wrapper state (`apply.ts`) · kept 2026-12-24
- When the restore fails too, only the refusal, the logs and the history are guaranteed (`apply.ts`) · kept 2026-12-24
