# Story 006: Draw rules in auto and fide modes

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-22

## Context

Repetition and move-count draws are counted by the wrapper. In `auto` threefold and fifty-move end the game; in `fide` they only make a draw claimable, while fivefold and seventy-five-move end it. chess.js 1.4.0 has no fivefold or 75-move API and reports `isDraw()` even on checkmate at half-move 150.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: Repetition key = placement + side + castling + ep square only when a legal ep capture exists (FIDE 9.2), from FEN fields 1-4. `auto`: threefold then fifty-move (100 half-moves) end; `fide`: fivefold then seventy-five-move (150) end, threefold or fifty-move set `drawClaimable`. Checkmate is checked before any draw.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Probed: `fen()` prints the ep square only when a legal capture exists (including the pinned-pawn case); a unit test pins this.

**Control Manifest Rules (this layer)**:
- Required: the repetition key per FIDE 9.2; compute draws in the wrapper
- Forbidden: reading `isThreefoldRepetition`, `isDrawByFiftyMoves`, `isDraw` from chess.js

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 13: **GIVEN** vị trí chuẩn, **WHEN** đi `g1f3 g8f6 f3g1 f6g8` hai lần, **THEN** ở `auto` ván hòa `threefold`. Ở `fide` ván vẫn `playing` và `drawClaimable` bật cho Trắng; nếu Trắng yêu cầu thì hòa `threefold`; nếu Trắng đi `e2e4` thay vì yêu cầu thì `drawClaimable` tắt và yêu cầu gửi sau đó bị từ chối `draw-not-claimable`.
- [ ] AC 14 †: **GIVEN** `fide`, đi tiếp chuỗi Mã ở AC 13 tới khi vị trí đầu xuất hiện lần thứ 5 (sau 16 nửa nước), **THEN** ván tự hòa `fivefold`. Ở lần thứ 3 và thứ 4 chỉ có `drawClaimable`.
- [ ] AC 15: **GIVEN** `4k3/8/8/8/8/8/8/R3K3 w - - 99 80`, **WHEN** đi `a1a2`, **THEN** `auto` hòa `fifty-move`; `fide` vẫn `playing`, `drawClaimable` bật. † Cùng vị trí với nửa nước `149`, `fide`, **WHEN** đi `a1a2`, **THEN** hòa `seventy-five-move`.
- [ ] AC 16 †: **GIVEN** `k7/8/1K6/8/8/8/8/7R w - - 149 100`, `fide`, **WHEN** đi `h1h8`, **THEN** Trắng thắng `checkmate` (không phải `seventy-five-move`).

---

## Implementation Notes

*Derived from ADR-0004 §2, §4:*

- The claim itself is an `ExternalEvent` `{ kind: 'claim'; side; reason: 'threefold' | 'fifty-move' }` (ADR-0004 Key Interfaces), `fide` only. This story needs it for AC 13; story 008 owns the other external events.
- A claim whose stated condition is false, or not the claimant's turn, → `draw-not-claimable`.

---

## Out of Scope

- Story 007: draws at creation, threefold vs fifty-move tie, claim + undo, copy keeping counters
- Story 008: resign, timeout, agreement

---

## Files

- `src/foundation/rules/draws.ts` (new)
- `src/foundation/rules/apply.ts` (draw end after board end; repetitionKey moved to draws.ts)
- `src/foundation/rules/rules.ts` (status drawClaimable, external(), undo-not-allowed after a claim)
- `src/foundation/rules/types.ts` (ClaimReason, ExternalEvent claim variant, GameResult.by, drawClaimable union)
- `src/foundation/rules/index.ts` (exports)
- `tests/unit/rules/draws.test.ts` (new, 19 tests)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-006 Draw rules in auto and fide modes** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/draws.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/rules/draws.test.ts

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-005-board-game-end.md`
- Unlocks: `production/epics/chess-rules/story-007-draw-edge-cases.md`

## Completion Notes
**Completed**: 2026-12-22
**Criteria**: 4/4 passing (AC 13, 14, 15, 16; none deferred)
**Deviations**: None
**Test Evidence**: tests/unit/rules/draws.test.ts (19 tests; full suite 300 passing, tsc exit 0, smoke exit 0)
**Reviewed by**: /code-review (you said you ran it; not verified here) — session review APPROVED WITH SUGGESTIONS after a lead-programmer engine review; suggestions 1, 2, 4 applied; tie-case and claim-at-creation tests left for CR-007

## Calls beyond the design
- Undo after an accepted claim refuses with `undo-not-allowed` (`src/foundation/rules/rules.ts`) · kept 2026-12-22
- A claim on a non-playing game gives `event-not-allowed`; a claim with an unknown reason gives `draw-not-claimable`; `drawClaimable` shows `threefold` when both draws hold; `auto` checks threefold before fifty-move (`src/foundation/rules/draws.ts`) · kept 2026-12-22
- Draw thresholds 3, 5, 100, 150 are named constants, not data-file values (`src/foundation/rules/draws.ts`) · kept 2026-12-22
