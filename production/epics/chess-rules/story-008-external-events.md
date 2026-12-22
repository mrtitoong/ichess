# Story 008: External events

> **Epic**: Chess Rules
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Results that come from outside the board: resign, timeout (with the reduced insufficient-material set for the side that did not run out of time) and agreement. Such results cannot be undone.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: `external(g, ev): R<GameResult>` handles `resign`, `timeout`, `agreement` and `claim` per GDD Core Rule 7; results carry `external: true` and `by`; `event-not-allowed` when the game is not `playing`; `draw-mode-locked` cannot occur because no API changes the mode after `create`.
**ADR Version**: 2026-12-10 (Key Interfaces amended 2026-12-18)

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: No library call involved; pure wrapper logic.

**Control Manifest Rules (this layer)**:
- Required: return GDD codes through `R<T>`
- Forbidden: letting a library exception escape `rules`

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 17: **GIVEN** `4k3/8/8/8/8/8/8/R3K3 w - - 0 1`, **WHEN** Trắng hết giờ, **THEN** hòa `timeout-vs-insufficient` (Đen chỉ còn Vua). **WHEN** Đen hết giờ (ván khác cùng vị trí), **THEN** Trắng thắng `timeout`.
- [ ] AC 18: **GIVEN** `4k3/8/8/8/8/8/8/1N2K3 w - - 0 1`, **WHEN** Đen hết giờ, **THEN** hòa `timeout-vs-insufficient`. **GIVEN** `4k3/p7/8/8/8/8/8/1N2K3 w - - 0 1`, **WHEN** Đen hết giờ, **THEN** Trắng thắng `timeout`.
- [ ] AC 19: **GIVEN** ván `playing`, **WHEN** Đen xin thua, **THEN** Trắng thắng `resign`. **WHEN** lùi nước sau đó, **THEN** bị từ chối `undo-not-allowed`, kết quả giữ nguyên. **WHEN** đổi chế độ hòa giữa ván, **THEN** bị từ chối `draw-mode-locked`.
- [ ] AC 34: **GIVEN** một ván đã `ended` do `checkmate`, và một bài `free-move`, **WHEN** gửi xin thua hoặc hết giờ vào từng cái, **THEN** cả hai bị từ chối `event-not-allowed`.

---

## Implementation Notes

*Derived from ADR-0004 §3, §4 and Key Interfaces:*

- `ExternalEvent`: `resign { side }` (side that resigns), `timeout { side }` (side that ran out), `agreement`, `claim { side, reason }`.
- **AC 19 `draw-mode-locked`:** ADR-0004 §3 says this code cannot occur because the API offers no way to change the draw mode after `create`. The test asserts that guarantee (no such method on `Rules`, checked at type level), not a runtime rejection. If `/story-readiness` judges this does not satisfy the GDD wording, raise it with the owner before implementing.
- The `free-move` branch of AC 34 needs story 010; if it is not done yet, that branch moves to story 010's tests.

---

## Out of Scope

- Story 006: the `claim` event
- Story 010: `free-move` mode

---

## Files

- `src/foundation/rules/external.ts`
- `tests/unit/rules/external-events.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-008 External events** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/external-events.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-005-board-game-end.md`
- Unlocks: None
