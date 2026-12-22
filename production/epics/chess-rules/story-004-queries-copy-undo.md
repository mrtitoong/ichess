# Story 004: Queries, copy, undo and SAN/UCI

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-22

## Context

The read side of a game and the two state operations other systems lean on: copying a game (consequence replay and mistake detection explore lines on copies) and undoing moves.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: Copy rebuilds a new handle from start FEN + draw mode + move list (no shared objects); undo pops the last move and restores the previous position and counters; SAN conversion goes through the library.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Behaviour from chess.js `.d.ts` and probes only.

**Control Manifest Rules (this layer)**:
- Required: keep game state in the wrapper (start FEN, applied UCI moves, position stack, counters)
- Forbidden: reading history from the library as a source of truth

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 8: **GIVEN** `4k3/8/8/3n4/8/2N2B2/8/4K3 w - - 0 1`, **WHEN** hỏi quân trên d5, **THEN** là Mã đen. **GIVEN** vị trí chuẩn, **WHEN** hỏi nước hợp lệ từ g1, **THEN** đúng bằng {`g1f3`, `g1h3`}. *(The "attackers of a square" query is post-MVP.)*
- [ ] AC 9: **GIVEN** một ván đã đi `e2e4 e7e5`, **WHEN** một bản sao đi `g1f3`, **THEN** FEN của ván gốc không đổi. **WHEN** lùi 2 lần trên ván gốc, **THEN** FEN bằng vị trí chuẩn. **WHEN** lùi thêm lần thứ 3, **THEN** bị từ chối với mã `undo-nothing` và FEN không đổi.
- [ ] AC 20: **GIVEN** `4k3/8/8/8/8/8/8/1N1NK3 w - - 0 1`, **WHEN** đổi UCI `b1c3` sang SAN, **THEN** ra `Nbc3`. **WHEN** đổi SAN `Ndc3` sang UCI, **THEN** ra `d1c3`.

---

## Implementation Notes

*Derived from ADR-0004 §2 and Key Interfaces:*

- `pieceAt(g, sq)`, `legalMoves(g, from?)`, `copy(g)`, `undo(g)`, `toSan(g, uci)`; plus a SAN→UCI conversion for AC 20 (name settled here).
- Copy cost is O(plies); acceptable for games of a few hundred plies.
- `undo-not-allowed` (after an external result) is tested in story 008.

---

## Out of Scope

- Story 007: copy carrying repetition counters (AC 40)
- Story 008: undo after an external event

---

## Files

- `src/foundation/rules/rules.ts`
- `src/foundation/rules/types.ts`
- `src/foundation/rules/index.ts`
- `tests/unit/rules/queries-copy-undo.test.ts`

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-004 Queries, copy, undo and SAN/UCI** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/queries-copy-undo.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-003-apply-moves.md`
- Unlocks: None

## Completion Notes
**Completed**: 2026-12-22
**Criteria**: 3/3 passing (none deferred)
**Deviations**: None
**Test Evidence**: tests/unit/rules/queries-copy-undo.test.ts (13 tests; 85/85 rules tests pass)
**Reviewed by**: /code-review (you said you ran it; not verified here)

## Calls beyond the design
- `undo` reports `undo-nothing` when chess.js cannot undo, no new reject code (`src/foundation/rules/rules.ts` `undo`) · kept 2026-12-22
- `uciFromSan` strict exact-SAN match after stripping `+ # ! ?`; `toSan` and `uciFromSan` return `game-over` on an ended game (`rules.ts`) · kept 2026-12-22
