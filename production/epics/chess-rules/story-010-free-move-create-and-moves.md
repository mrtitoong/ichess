# Story 010: free-move mode, creation and moves

> **Epic**: Chess Rules
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The curriculum's `free-move` exercises use positions with no opponent king where the learner moves again and again. The wrapper validates such a position with its own `free-*` checks, loads it with `skipValidation`, and after each learner move rewrites the FEN so the learner is to move again.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-002`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: `free-move` FEN checks: `fen-fields`, `fen-bad-placement`, `fen-king-count` (more than one king), `fen-pawn-on-back-rank`, `fen-bad-counters`, then `free-opponent-king`, `free-castling-or-ep`, `free-king-attacked`. After each move the FEN is rewritten (learner to move, castling and ep `-`) and reloaded with `skipValidation`; no game-end checks; status `exercise`.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Probed: `skipValidation` loads a position with no black king and generates moves. `load` clears the library's history.

**Control Manifest Rules (this layer)**:
- Required: in `free-move`, use wrapper state only for SAN, history, undo and copy
- Forbidden: reading history from the library

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 22: **GIVEN** `free-move` với `8/8/8/p7/8/2p5/7p/R7 w - - 0 1`, **WHEN** đi lần lượt `a1a5`, `a5h5`, `h5h2`, **THEN** cả 3 nước đều được nhận, lượt luôn thuộc Trắng, lịch sử đúng bằng [`a1a5`, `a5h5`, `h5h2`], trạng thái vẫn `exercise`, và không có kết thúc ván nào được báo.
- [ ] AC 23: **GIVEN** `free-move`, **WHEN** tạo bài với `4k3/8/8/8/8/8/8/R7 w - - 0 1`; `8/8/8/8/8/8/8/R3K3 w Q - 0 1`; `8/8/8/8/8/8/r7/K7 w - - 0 1`, **THEN** bị từ chối lần lượt `free-opponent-king`, `free-castling-or-ep`, `free-king-attacked`.
- [ ] AC 24: **GIVEN** `free-move` với `8/8/8/8/8/8/1r6/K7 w - - 0 1`, **WHEN** đi `a1a2`, **THEN** bị từ chối vì Vua đi vào ô bị tấn công. **WHEN** đi `a1b2`, **THEN** được nhận.
- [ ] AC 32: **GIVEN** `free-move` với `8/8/8/8/8/8/p7/8 b - - 0 1`, **WHEN** hỏi nước hợp lệ, **THEN** đúng 4 nước phong cấp (`a2a1q`, `a2a1r`, `a2a1b`, `a2a1n`) và lượt vẫn thuộc Đen sau mỗi nước. **GIVEN** `free-move` với `8/8/8/8/8/8/8/R3K3 b - - 0 1`, **WHEN** tạo bài, **THEN** bị từ chối `free-opponent-king`.
- [ ] AC 40 (`exercise` branch, deferred from story 007): **GIVEN** ván `exercise`, **WHEN** tạo bản sao, **THEN** bản sao ở `exercise` với cùng lịch sử. Replace the `it.todo` in `tests/unit/rules/draw-edge-cases.test.ts` with this test.
- [ ] AC 34 (`free-move` branch, deferred from story 008): **GIVEN** a `free-move` exercise, **WHEN** resign or timeout is sent, **THEN** `event-not-allowed`. Replace the `it.todo` in `tests/unit/rules/external-events.test.ts` with this test.
- [ ] AC 42 (deferred from story 009): **GIVEN** ván `exercise` (AC 22 sau 1 nước), **WHEN** xuất cho Stockfish, **THEN** bị từ chối `export-not-standard`. Replace the `it.todo` in `tests/unit/rules/exports.test.ts` with this test.

---

## Implementation Notes

*Derived from ADR-0004 §3, §5:*

- Created through `create(fen, { drawMode, freeMove: true })`.
- History holds learner moves only; the `san` returned by each library `move()` is kept by the wrapper.
- Copy replays the move list and repeats the FEN rewrite after every ply.
- Pick up any `exercise` branches deferred from stories 007, 008 and 009 if those stories ran first (see their notes).

---

## Out of Scope

- Story 011: no-legal-move position, undo, PGN refusal, the `d3` ep bug
- Curriculum epic: the build check that a `free-move` start has a legal move (AC 25 [Build])

---

## Files

- `src/foundation/rules/free-move.ts`
- `src/foundation/rules/fen-checks.ts`
- `tests/unit/rules/free-move.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-010 free-move mode, creation and moves** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/free-move.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-003-apply-moves.md`
- Unlocks: `production/epics/chess-rules/story-011-free-move-edge-cases.md`
