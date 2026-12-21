# Story 002: FEN checks, part 2

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-21

## Context

Completes FEN validation with the two † checks the library gets wrong in 1.4.0 (it accepts an impossible en-passant square and silently normalises a `1.5` counter), and pins the first-failing-check order with a test.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: The wrapper runs every † check before the library in a fixed order; counters are checked by regex `^\d+$` (half-move ≥ 0, move number ≥ 1) before the library sees them.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Probed 2026-12-10/12-03: chess.js 1.4.0 accepts the FEN of AC 31 and the counter `1.5`. Take behaviour only from its `.d.ts` and probes.

**Control Manifest Rules (this layer)**:
- Required: run the † checks in GDD order, including the counter regex before the library
- Forbidden: letting a library exception escape `rules`

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md` and ADR-0004 Validation Criteria, scoped to this story:*

- [ ] AC 31 †: **GIVEN** FEN `4k3/8/8/3pP3/8/8/8/4K3 w - e6 0 2` (ô bắt tốt qua đường e6 nhưng không có Tốt đen nào ở e5), **WHEN** tạo ván, **THEN** bị từ chối với mã `fen-ep-mismatch`.
- [ ] AC 37 †: **GIVEN** lần lượt các FEN `4k3/8/8/8/8/8/8/4K3 w - - x 1`, `... - - -1 1`, `... - - 0 0`, `... - - 1.5 1`, `... - - 0 1.5`, `... - - +1 1`, `... - - 1e2 1`, **WHEN** tạo ván, **THEN** cả 7 bị từ chối với mã `fen-bad-counters`.
- [ ] ADR-0004 Validation 2 (FEN part): a test asserts each FEN rejection code and that the **first** failing check in the ADR §3 order is the one reported when a FEN breaks several rules.

---

## Implementation Notes

*Derived from ADR-0004 §3:*

- Order: `fen-fields`, `fen-bad-placement`, `fen-king-count`, `fen-pawn-on-back-rank`, `fen-side-not-to-move-in-check`, `fen-castling-mismatch`, `fen-ep-mismatch`, `fen-bad-counters`.
- En-passant check: the ep square must be consistent with the position (a pawn of the side that just moved two squares sits in front of it).
- `validateFen(fen): R<true>` returns a code, not a boolean.

---

## Out of Scope

- Story 001: the first six checks
- Story 010: the `free-move` FEN checks

---

## Files

- `src/foundation/rules/fen-checks.ts` — modified (`fen-ep-mismatch`, `fen-bad-counters` appended in order)
- `tests/unit/rules/fen-validation.test.ts` — created (37 tests)
- `tests/unit/rules/create-game.test.ts` — modified (internal-error test now forces the library throw with a spy)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **CR-002 FEN checks part 2** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/fen-validation.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/rules/fen-validation.test.ts

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-001-create-game-fen-checks.md`
- Unlocks: None

## Completion Notes
**Completed**: 2026-12-21
**Criteria**: 3/3 passing (none deferred)
**Deviations**: `tests/unit/rules/create-game.test.ts` changed: its "library refuses → logged, `fen-bad-placement`" test used a bad counter as a stand-in, which this story now catches as `fen-bad-counters`. No real FEN reaches the library-refused path any more (every refusal in chess.js 1.4.0 `validateFen` is caught first), so the test now spies on `Chess.prototype.load` to throw on the validating load.
**Test Evidence**: `tests/unit/rules/fen-validation.test.ts` (37 tests; first-failing-check table covers every adjacent pair; watched 17 fail with the ep check disabled and the counter regex loosened); unit project 247 passed; build and smoke exit 0.
**Reviewed by**: self review in /dev-story auto-run (owner asked for no-ask flow 2026-12-21)

## Calls beyond the design
- ep check = GDD Edge Case conditions (square empty, pawn of the side that just moved in front, a pawn of the side to move beside it) plus rank 6 (White to move) / 3 (Black); the origin square being empty and pins are not checked · kept 2026-12-21
- An ep field that is not `-` or `[a-h][36]` → `fen-ep-mismatch` (not `fen-fields`) · kept 2026-12-21
- Half-move counter checked before move number; leading zeros accepted (`^\d+$`) · kept 2026-12-21
