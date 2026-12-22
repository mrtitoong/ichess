# Story 007: play request

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Wires the weakening layer (story 006) into the `play` request: the level entry sets MultiPV and depth, `N_eff` caps MultiPV at the number of legal moves, and the rng is consumed in a fixed pattern so a seeded game replays exactly.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-003`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: `play({ fen, moves?, level, owner, rng })` sends `ucinewgame`, `MultiPV <N_eff>`, `isready`, `position`, `go depth <level depth>`; candidates come from the scored MultiPV lines and F3 picks among them. Skill 20 always.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: MultiPV larger than the number of legal moves is not sourced; this story sends `N_eff` so the question does not arise.

**Control Manifest Rules (this layer)**:
- Required: run engine Skill 20 always; weaken only in the injected-`rng` layer; read the level table from `deps.tuning`
- Forbidden: `UCI_LimitStrength`; a hint or analysis path reachable from `ai-opponent` real play

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 18: **GIVEN** chỉ có 2 nước hợp lệ mà N = 12, **WHEN** `play`, **THEN** engine nhận `MultiPV 2` (N_eff = 2) và nước chọn là một trong 2 nước đó.
- [ ] AC 20: **GIVEN** bất kỳ mức nào, **WHEN** `play`, **THEN** engine nhận `Skill Level 20` và không bao giờ nhận `UCI_LimitStrength true`.
- [ ] AC 30: **GIVEN** rng có seed cố định, **WHEN** `play`, **THEN** `rng` được gọi đúng 2 lần: lần 1 so với `blunderChance`, lần 2 chọn chỉ số `floor(rng × |S|)`.
- [ ] AC 31: **GIVEN** mức `beginner-3`, **WHEN** `play`, **THEN** engine nhận `go depth 8` và `MultiPV 5` (khớp bảng mức).

---

## Implementation Notes

*Derived from ADR-0003 §4, §6:*

- AC 31's numbers are the GDD defaults for `beginner-3`; the test reads them from `makeTuning()` so a tuning change does not break it, and asserts they reach the UCI lines.
- `play` time cap: `play_time_cap_ms` (fallbacks in story 008).

---

## Out of Scope

- Story 008: illegal picks, time-cap fallbacks, F4 statistics

---

## Files

- `src/foundation/engine/engine-core.ts`
- `tests/unit/engine/play.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-007 play request** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/play.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-006-bot-candidate-selection.md`
- Unlocks: `production/epics/stockfish-integration/story-008-play-fallbacks.md`
