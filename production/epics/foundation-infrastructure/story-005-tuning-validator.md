# Story 005: Tuning validator

> **Epic**: Foundation Infrastructure
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-21

## Context

Every GDD tuning value lives in one `data/tuning/tuning.json`, and a bad value must fail the build. This story writes the pure checker, `validateTuning`, with its `LIMITS` table and `CONSTRAINTS` list, tested on synthetic configs only. Story 006 then wires it into the build against the real file.

**GDD**: none (infrastructure epic); ranges come from the GDDs' "safe range" columns (interactive-board F2-F3, consequence-replay Constants, mistake-detection Constants, mastery-check F1, ai-opponent Constants, mistake-log Constants, stockfish-integration Constants F2-F4, local-storage rules 7-8)
**Requirement**: none in the TR registry (infrastructure epic with no GDD); traced to ADR-0008 §4 and Validation Criteria items 1, 2, 7
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0008: Tuning data and build-time constant checks
**ADR Decision Summary**: `validateTuning(config: unknown)` returns `{ errors, unsourced }`: structure checks, static ranges from a `LIMITS` table, eight cross-section `CONSTRAINTS`; seven keys with no sourced range get a structural minimum only and are listed in `unsourced`.
**ADR Version**: 2026-12-11

**Engine**: Web (Vitest 5.0.5) | **Risk**: LOW
**Engine Notes**: Lives under `tests/` and is never imported by `src/`.

**Control Manifest Rules (this layer)**:
- Required: add a `LIMITS` entry or a `CONSTRAINTS` item in the same change as a new tuning key; change a range or constraint only together with its GDD passage
- Forbidden: importing anything under `tests/` from `src/`; a runtime validator at startup (ADR-0008 Alternative 2)

---

## Acceptance Criteria

*From ADR-0008 Validation Criteria, scoped to this story:*

- [ ] For every `LIMITS` entry and every constraint (`view-le-ply`, `animmax-le-ply`, `return-le-animmax`, `replay-auto-gate`, `loss-vs-material`, `verdict-le-depth`, `pivot-lt-continue`, `lock-lt-open`), one unit test fails with a finding that names the key one step beyond the boundary, and passes at the boundary
- [ ] Structure: a missing key, an unknown key, a string where a number is expected, a float where an int is expected, `NaN`, and a duplicate level name each fail; `engine.levels` with zero entries fails
- [ ] `unsourced` lists exactly the seven keys `analysis_depth`, `analysis_time_cap_ms`, `play_time_cap_ms`, `engine_load_timeout_ms`, `engine_restart_max`, `open_timeout_ms`, `lock_wait_ms`

---

## Implementation Notes

*Derived from ADR-0008 §4:*

```ts
type Finding = { section: string; key: string; check: string; message: string };
function validateTuning(config: unknown): { errors: Finding[]; unsourced: string[] };
```

- `LIMITS`: `{ section, key, kind, min, max, source }`, `source` naming the GDD heading. Static ranges are copied from the GDDs' safe-range columns; this table is their only code copy.
- Notes from the ADR: `replay_max_plies` lower bound 3 in `LIMITS`, upper bound through `replay-auto-gate`; `ply_delay_ms` upper bound 2000 in `LIMITS`, lower bound through `view-le-ply`; `pivot_pct` through `pivot-lt-continue`; `bot_min_think_ms` range 300-2000 (0 only via `makeTuning` overrides, never the data file).
- The seven unsourced keys get only a structural minimum (integer; ≥ 1, ≥ 0 for `engine_restart_max`), marked `range: 'structural'`.
- All findings are errors; there are no warnings.
- Tests build synthetic configs inline in this story; `makeTuning()` arrives in story 006, whose test then asserts it passes this validator.

---

## Out of Scope

- Story 006: `tuning.json` itself, `TuningConfig` types, `makeTuning()`, the `tuning` Vitest project and build wiring

---

## Files

- `tests/tuning/limits.ts` — created (LIMITS, LEVEL_LIMITS, CONSTRAINTS, validateTuning)
- `tests/unit/tuning/validate.test.ts` — created (88 table-driven tests)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-005 Tuning validator** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/tuning/validate.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/tuning/validate.test.ts

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: `production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md`

## Completion Notes
**Completed**: 2026-12-21
**Criteria**: 3/3 passing (none deferred)
**Deviations**: none
**Test Evidence**: `tests/unit/tuning/validate.test.ts` (88 tests; watched 26 fail with range `>`→`>=`, `pivot-lt-continue` `<`→`<=` and the duplicate-name check disabled). Ranges spot-checked against interactive-board F2, mastery-check F1, mistake-log Constants.
**Reviewed by**: self review in /dev-story auto-run (owner asked for no-ask flow 2026-12-21)

## Calls beyond the design
- `engine.levels` field ranges (N 1–20, maxLossCp 0–500, blunderChance 0–1 float, depth 1–20) taken from the stockfish-integration F3 Variables "Range" column (the GDD has no column called "safe range" for them), in a separate `LEVEL_LIMITS` table · kept 2026-12-21
- `Finding.check` values: `type|missing|unknown|finite|int|range|empty|duplicate-name|<constraint id>`; level keys reported as `levels[i].<field>` · kept 2026-12-21
- A constraint is skipped when one of its keys is not a usable number (that key gets only its structural finding) · kept 2026-12-21
- Level entries reject unknown fields; names compared exactly (case-sensitive), whitespace-only name fails · kept 2026-12-21
