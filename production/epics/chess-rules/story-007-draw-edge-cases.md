# Story 007: Draw edge cases

> **Epic**: Chess Rules
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-22

## Context

The draw rules of story 006 under the harder conditions the 2026-12-03 reviews added: a FEN that is already drawn at creation, two draw conditions becoming true on the same move, undo after a claimed or automatic draw, and copies that must carry the repetition counters.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: Game-end checks run at creation too; `auto` checks threefold before fifty-move; a claim is an external result (not undoable); a board result is undoable; copy replays the move list so counters are rebuilt, never shared.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: none beyond story 006.

**Control Manifest Rules (this layer)**:
- Required: compute draws in the wrapper, in GDD order
- Forbidden: reading draw state from chess.js

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 36: **GIVEN** `4k3/8/8/8/8/8/8/R3K3 w - - 100 80`, **WHEN** tạo ván `auto`, **THEN** `ended`, hòa, `fifty-move`. **WHEN** tạo `fide`, **THEN** `playing` và `drawClaimable` bật cho Trắng. Cùng FEN với nửa nước `150`, `fide`, **THEN** `ended`, `seventy-five-move`.
- [ ] AC 41: **GIVEN** `4k3/8/8/8/8/8/8/R3K3 w - - 92 80`, **WHEN** đi `a1a2 e8d8 a2a1 d8e8 a1a2 e8d8 a2a1 d8e8`, **THEN** `auto` hòa `threefold` (không phải `fifty-move`). `fide` vẫn `playing`, `drawClaimable` bật; Trắng yêu cầu `fifty-move` thì hòa `fifty-move`; trên ván khác cùng chuỗi, yêu cầu `threefold` thì hòa `threefold`.
- [ ] AC 29: **GIVEN** `fide` và ván ở AC 13 khi `drawClaimable` bật cho Trắng, **WHEN** Trắng yêu cầu hòa, **THEN** `ended` lý do `threefold`; lùi nước bị từ chối và kết quả giữ nguyên. **GIVEN** ván `fide` ở AC 14 đã tự hòa `fivefold`, **WHEN** lùi nước, **THEN** ván trở lại `playing`.
- [ ] AC 40: **GIVEN** ván `auto` đã đi `g1f3 g8f6 f3g1 f6g8`, **WHEN** tạo bản sao rồi đi lại chuỗi đó trên bản sao, **THEN** bản sao `ended` `threefold`, ván gốc vẫn `playing`, FEN gốc không đổi. Lùi 1 nước trên bản sao → `playing`. **GIVEN** ván `exercise`, bản sao ở `exercise` với cùng lịch sử.

---

## Implementation Notes

*Derived from ADR-0004 §2, §4:*

- `drawClaimable` may name one condition; when both hold (AC 41) the claim accepts either reason.
- The `exercise` branch of AC 40 needs `free-move` mode (story 010); if story 010 is not done yet, that branch is written as a test in story 010 instead, and this story records the move.

---

## Out of Scope

- Story 008: resign, timeout, agreement
- Story 010: `free-move` mode itself

---

## Files

- `tests/unit/rules/draw-edge-cases.test.ts` (new, 15 tests + 1 todo for the exercise branch of AC 40, story 010)
- No source change: stories 005 and 006 already satisfied every criterion (`draws.ts` untouched)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-007 Draw edge cases** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/draw-edge-cases.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/rules/draw-edge-cases.test.ts

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-006-draw-rules.md`
- Unlocks: None

## Completion Notes
**Completed**: 2026-12-22
**Criteria**: 4/4 passing (AC 40 `exercise` branch moved to story 010 per Implementation Notes; recorded as an AC line there and an `it.todo` here)
**Deviations**: OUT OF SCOPE: `story-010-free-move-create-and-moves.md` gained the AC 40 hand-off line. No source change.
**Test Evidence**: `tests/unit/rules/draw-edge-cases.test.ts` (15 tests + 1 todo; full suite 315 passed). Copy-isolation test watched failing against a shared-counter mutation of `copy()`.
**Reviewed by**: /code-review 2026-12-22 (this session; NOT ASSESSED only for the engine helper not run; suggestions 1-3 applied)

## Calls beyond the design
- AC 40 `exercise` branch deferred to story 010 (`it.todo` in `tests/unit/rules/draw-edge-cases.test.ts`, AC line in story 010) · kept 2026-12-22
- A claim at creation followed by undo gives `undo-nothing`, not `undo-not-allowed` (`rules.ts` undo check order; pinned in `draw-edge-cases.test.ts`) · kept 2026-12-22
- When threefold and fifty-move both hold in `fide`, `status().drawClaimable` is `'threefold'` (`draws.ts` `claimableDraw`); either claim is accepted · kept 2026-12-22
