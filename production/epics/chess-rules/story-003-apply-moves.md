# Story 003: Applying moves

> **Epic**: Chess Rules
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Moves enter as UCI strings and are accepted only on an exact match with a legal move the library generates. chess.js 1.4.0 accepts a spurious promotion piece (`e2e4q` → `e4`), so its own `move()` is never the legality test.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: Move checks in GDD order: `game-over`, UCI regex (`move-bad-syntax`), then exact `lan` match against `moves({ verbose: true })`; no match → `move-promotion-missing` if a promoting move with the same from/to exists, else `move-illegal`. The wrapper records the library's canonical `lan`.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Probed: an illegal `move()` throws; a promotion move object without a piece throws; `e2e4q` is accepted by the library.

**Control Manifest Rules (this layer)**:
- Required: accept a move only on an exact `lan` match against `moves({ verbose: true })`; record the library's canonical `lan`
- Forbidden: using the library's `move()` as the legality test or letting it pick a promotion piece

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md` and ADR-0004 Validation Criteria, scoped to this story:*

- [ ] AC 5: **GIVEN** vị trí chuẩn, **WHEN** đi `e2e4`, **THEN** nước được nhận, trả về UCI `e2e4`, SAN `e4`, không bắt quân, không chiếu, và tới lượt Đen. **WHEN** đi `e2e5`, **THEN** bị từ chối với mã `move-illegal` và FEN trước và sau giống hệt nhau.
- [ ] AC 6 †: **GIVEN** `4k3/P7/8/8/8/8/8/4K3 w - - 0 1`, **WHEN** đi `a7a8`, **THEN** bị từ chối với mã `move-promotion-missing` và FEN không đổi. **WHEN** đi `a7a8q`, **THEN** SAN là `a8=Q+` và có cờ phong cấp. **WHEN** đi `a7a8n` (trên một bản sao), **THEN** SAN là `a8=N` và không chiếu.
- [ ] AC 7: **GIVEN** `r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1`, **WHEN** đi `e1g1`, **THEN** SAN là `O-O` và có cờ nhập thành. Hai nước `e1h1` và `E1G1` thì bị từ chối. **GIVEN** `4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2`, **WHEN** đi `e5d6`, **THEN** Tốt đen ở d5 biến mất và quân bị bắt báo là Tốt.
- [ ] AC 30 + ADR Validation 2: **GIVEN** `e2e4x`, `e2`, `e9e4`, `e7e8k`, `e7e8p`, `0000`, `E2E4`, **WHEN** gửi từng chuỗi, **THEN** cả 7 bị từ chối với `move-bad-syntax` trước khi hỏi thư viện, trạng thái không đổi; and `e2e4q` → `move-illegal`, `e1h1` → `move-illegal`.

---

## Implementation Notes

*Derived from ADR-0004 §2, §3:*

- `apply(g, uci): R<AppliedMove>` with `uci, san, captured, check, castle, promotion`.
- Push the position onto the wrapper's stack and update half-move clock and repetition counter on each accepted move (the counters are read by stories 005-007).
- AC 6 needs `copy` for the `a7a8n` branch: a minimal copy (rebuild from start FEN + draw mode + move list) may be added here; story 004 owns its full criteria.
- `game-over` check comes first; it becomes testable once story 005 can end a game.

---

## Out of Scope

- Story 004: queries, full copy and undo criteria, SAN↔UCI conversion
- Story 005: game end after a move

---

## Files

- `src/foundation/rules/rules.ts`
- `src/foundation/rules/apply.ts`
- `tests/unit/rules/apply-move.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **CR-003 Apply moves** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/apply-move.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-001-create-game-fen-checks.md`
- Unlocks: `production/epics/chess-rules/story-004-queries-copy-undo.md`, `production/epics/chess-rules/story-005-board-game-end.md`, `production/epics/chess-rules/story-010-free-move-create-and-moves.md`
