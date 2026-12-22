# Story 006: Bot loss formula and candidate set

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The weakening layer that makes `beginner-1…4` beatable: Stockfish always plays at Skill 20, and this pure function turns its MultiPV lines into a loss per candidate (F2) and picks among the allowed candidates with an injected rng (F3). Mate scores and Black-to-move positions need care.

**GDD**: `design/gdd/stockfish-integration.md` (Formulas F2, F3)
**Requirement**: `TR-stockfish-003`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: Weakening runs only in the injected-rng layer over the scored MultiPV lines; the level table (`N`, `maxLossCp`, `blunderChance`, `depth`) comes from `deps.tuning.levels`.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Pure function; seeded rng in tests (no time or random dependence).

**Control Manifest Rules (this layer)**:
- Required: run engine Skill 20 always; weaken play only in the injected-`rng` layer
- Forbidden: Stockfish Skill Level/UCI_Elo for weakening (unseeded randomness)

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 15: **GIVEN** best = `mate 2`, ứng viên = `cp 300`, **THEN** loss = 99 698. **GIVEN** best = `cp 50`, ứng viên = `mate −3`, **THEN** loss = 100 047.
- [ ] AC 16: **GIVEN** mức `beginner-2`, engine giả trả 8 ứng viên với loss `[0, 40, 90, 150, 300, 410, 700, 900]`, **WHEN** rng trả 0.55 rồi chọn chỉ số tương ứng, **THEN** nước chọn nằm trong ứng viên 1–3. **WHEN** rng trả 0.12, **THEN** được phép chọn bất kỳ ứng viên nào trong 1–8. Với cùng seed, kết quả giống nhau qua mọi lần chạy.
- [ ] AC 17: **GIVEN** N = 1, **THEN** luôn chọn ứng viên 1 với mọi rng. **GIVEN** `blunderChance = 0`, **THEN** trong 1000 lượt không lần nào chọn ứng viên có loss > `maxLossCp`. **GIVEN** `maxLossCp = 0` và loss `[0, 0, 50]`, **THEN** chỉ chọn ứng viên 1 hoặc 2.
- [ ] AC 26: **GIVEN** Đen đến lượt, mức `beginner-2`, 8 ứng viên tốt nhất trước cho Đen với điểm góc nhìn Trắng `[+10, +50, +100, +160, +310, +420, +710, +910]`, **WHEN** `play`, **THEN** sau bước đổi góc nhìn `loss = [0, 40, 90, 150, 300, 410, 700, 900]` (không âm) và C = {1, 2, 3}, giống ca Trắng đến lượt.

---

## Implementation Notes

*Derived from ADR-0003 §2, §6 and the GDD Formulas F2-F3:*

- Read F2 (loss, mate mapping) and F3 (candidate set, blunder branch) from the GDD Formulas section; the numbers in AC 15 fix the mate mapping.
- The function takes the lines, the level entry and `rng`; it calls `rng` exactly twice (asserted in story 007, AC 30).

---

## Out of Scope

- Story 007: wiring into `play` (MultiPV, `N_eff`, `go depth`)
- Story 008: F4 statistics, illegal picks, time-cap fallbacks

---

## Files

- `src/foundation/engine/weakening.ts`
- `tests/unit/engine/weakening.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-006 Bot loss formula and candidate set** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/weakening.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-001-engine-core-load.md`
- Unlocks: `production/epics/stockfish-integration/story-007-play-request.md`
