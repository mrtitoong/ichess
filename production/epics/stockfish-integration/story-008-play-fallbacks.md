# Story 008: play fallbacks, illegal moves and F4

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

`play` must always return a legal move: an illegal pick is replaced by the next valid candidate in the same list, a time cap falls back through scored lines, `bestmove`, then the first legal move from `rules`. `analyse`, by contrast, fails on an illegal engine move. F4 checks the weakest level's statistics.

**GDD**: `design/gdd/stockfish-integration.md` (Formula F4, Edge Cases)
**Requirement**: `TR-stockfish-003`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: An illegal pick is replaced by the next valid candidate in the same list (never a new search) and logged `illegal-engine-move`; on time cap use the scored lines as `N_eff`, else `bestmove`, else the first legal move from `rules`; `play` never fails on timeout and carries `truncated: true`. `analyse` with an illegal move fails `illegal-engine-move`.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Seeded rng for AC 19's 10 000 draws; no time dependence.

**Control Manifest Rules (this layer)**:
- Required: replace an illegal pick with the next valid candidate in the same list (never a new search)
- Required: return every outcome as an `EngineResult`

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 19: (F4) **GIVEN** `beginner-1`, chỉ ứng viên 1 nằm trong ngưỡng, rng có seed cố định, **WHEN** chạy 10 000 lượt, **THEN** tỉ lệ chọn ứng viên 1 nằm trong khoảng 0.54 ± 0.02.
- [ ] AC 21: **GIVEN** ứng viên được chọn là nước bị Luật cờ từ chối, **WHEN** `play`, **THEN** trả ứng viên hợp lệ kế tiếp trong cùng danh sách, engine không nhận lệnh `go` thứ hai, và có một dòng log `illegal-engine-move`. **GIVEN** `analyse` trả nước bị từ chối, **THEN** yêu cầu thất bại với `illegal-engine-move`.
- [ ] AC 29: **GIVEN** `play` hết `play_time_cap_ms` với 3 trong 8 dòng MultiPV có điểm, **THEN** F3 dùng `N_eff = 3`, kết quả `truncated = true`. **GIVEN** không dòng nào có điểm nhưng có `bestmove`, **THEN** trả `bestmove` đó. **GIVEN** không có gì, **THEN** trả một nước hợp lệ theo Luật cờ; trong mọi ca không có lỗi.

---

## Implementation Notes

*Derived from ADR-0003 §6:*

- `play` fails only if no candidate in the list is legal and there is no fallback.
- The F4 check in AC 19 runs the selection function directly 10 000 times with a seeded rng; it must stay fast and deterministic.

---

## Out of Scope

- ai-opponent epic: GDD ai-opponent AC 29 (coached latency median)

---

## Files

- `src/foundation/engine/engine-core.ts`
- `src/foundation/engine/weakening.ts`
- `tests/unit/engine/play-fallbacks.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-008 play fallbacks, illegal moves and F4** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/play-fallbacks.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-007-play-request.md`, `production/epics/chess-rules/story-003-apply-moves.md`
- Unlocks: None
