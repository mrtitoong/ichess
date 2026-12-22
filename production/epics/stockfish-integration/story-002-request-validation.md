# Story 002: Request validation before the queue

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Requests that cannot produce a move resolve at once, without touching the worker: an invalid FEN or `moves` list, a position with no move (mate, stalemate, or a draw by rule), and an unknown level name.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: Requests are validated before queueing through the injected `rules`: `invalid-fen` (bad FEN or an illegal move in `moves`), `no-move` with `reason` (checkmate, stalemate or the draw kind from `rules`), `unknown-level`; each resolves immediately without touching the worker.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Pure logic over a fake transport; `rules` is the real module from the chess-rules epic.

**Control Manifest Rules (this layer)**:
- Required: validate each request before queueing (`invalid-fen`, `no-move`, `unknown-level` resolve without touching the worker)
- Required: `engine → rules` is the only same-layer import

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 5: **GIVEN** FEN bị Luật cờ từ chối (vị trí `free-move` không có Vua Đen), **WHEN** gửi `analyse`, **THEN** trả `invalid-fen` và engine giả không nhận được lệnh nào.
- [ ] AC 7: **GIVEN** FEN hết nước đi `7k/5Q2/8/8/8/8/8/K7 b - - 0 1`, **WHEN** gửi `play` hoặc `analyse`, **THEN** trả `no-move` kèm `stalemate`, và engine không nhận lệnh `go`.
- [ ] AC 25: **GIVEN** bảng mức chỉ có `beginner-1`…`beginner-4`, **WHEN** gửi `play` với tên `begginer-2`, **THEN** trả `unknown-level` và engine không nhận lệnh `go`.
- [ ] AC 33: **GIVEN** FEN mà Luật cờ báo hòa theo luật nhưng còn nước đi (`8/8/8/4k3/8/8/4K3/8 w - - 0 1`), **WHEN** gửi `play`, **THEN** trả `no-move` kèm loại hòa và engine không nhận lệnh `go`.

---

## Implementation Notes

*Derived from ADR-0003 §4, §5:*

- `rules` needs (ADR-0003 §2): validate FEN, validate and apply `moves`, legal moves, game-end kind. Use the names the chess-rules stories settled (`create`, `validateFen`, `apply`, `status`, `legalMoves`).
- An illegal move inside `moves` is `invalid-fen` (AC 6 second half is tested in story 003 with the `position` line).

---

## Out of Scope

- Story 003: the UCI sequence once a request is valid

---

## Files

- `src/foundation/engine/validate-request.ts`
- `src/foundation/engine/engine-core.ts`
- `tests/unit/engine/request-validation.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-002 Request validation before the queue** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/request-validation.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-001-engine-core-load.md`, `production/epics/chess-rules/story-002-fen-checks-part-2.md`, `production/epics/chess-rules/story-005-board-game-end.md`, `production/epics/chess-rules/story-006-draw-rules.md`, `production/epics/chess-rules/story-010-free-move-create-and-moves.md`
- Unlocks: None
