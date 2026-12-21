# Story 006: Tuning data, delivery and build gate

> **Epic**: Foundation Infrastructure
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

With the validator in place (story 005), this story creates the real `data/tuning/tuning.json`, its types in `shared-types`, the typed delivery from `app`, the `makeTuning()` test fixture, and the Vitest `projects` layout whose `tuning` project fails both builds on a bad value. The approach was proven by `prototypes/tuning-gate-spike/`.

**GDD**: none (infrastructure epic); default values come from each GDD's Constants table (the eight GDDs listed in ADR-0008 §2)
**Requirement**: none in the TR registry (infrastructure epic with no GDD); traced to ADR-0008 §2, §3, §5 and Validation Criteria items 3-6, plus ADR-0006 §6 (`projects` layout)
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0008: Tuning data and build-time constant checks; ADR-0006: Curriculum data format, loading and build-time checks (Vitest `projects` only)
**ADR Decision Summary**: One `tuning.json` with eight sections; `app` assigns it to `TuningConfig` (typed, never cast) and hands each factory its section; a Vitest `tuning` project runs before `vite build` in both builds, so a bad value never produces `dist/`.
**ADR Version**: ADR-0008 2026-12-11; ADR-0006 2026-12-11

**Engine**: Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: LOW
**Engine Notes**: Vitest 5 `projects` and the JSON-to-interface assignment were measured in the spike (2026-12-18), including npm scripts under Windows `cmd.exe`. Re-validate if Vitest or TypeScript is upgraded.

**Control Manifest Rules (this layer)**:
- Required: every GDD-listed tuning value in `data/tuning/tuning.json`, one section per module, snake_case keys; each module gets its section as `deps.tuning`
- Required: `const tuning: TuningConfig = tuningJson;` in `src/app/main.ts`; `makeTuning(overrides?)` from `tests/fixtures/tuning.ts` for unit-test input
- Required: run the Vitest `tuning` project before `vite build` in `build` and `build:single`
- Forbidden: casting the JSON (`as`); importing `tuning.json` from a module; hard-coding a tuning value; inline `VAR=value` env prefixes in `package.json`
- Guardrail: bundle gains about 2 KB of JSON; the gate ships no code

---

## Acceptance Criteria

*From ADR-0008 Validation Criteria items 3-6, scoped to this story:*

- [ ] `data/tuning/tuning.json` holds the eight sections of ADR-0008 §2 with each GDD's default values; `makeTuning()` and the real file both pass `validateTuning`, and the gate prints the seven unsourced keys
- [ ] `src/foundation/shared-types/tuning.ts` declares `TuningConfig` and its section interfaces; `src/app/main.ts` assigns the JSON with a type annotation, and a missing key or wrong type fails `tsc`
- [ ] A deliberately bad value in `tuning.json` fails `npm run build` and `npm run build:single` before any `dist/` or `dist-single/` is written; restored, both pass
- [ ] `dist/` and `dist-single/` do not contain the string `lock-lt-open`; `npm run test:tuning` and both build scripts pass under Windows `cmd`

---

## Implementation Notes

*Derived from ADR-0008 §2, §3, §5 and ADR-0006 §6:*

- `vite.config.ts`: replace `test.include` with `test.projects`: `unit` (`tests/unit/**/*.test.ts`) and `tuning` (`tests/tuning/**/*.test.ts`). The `content` project is added by the curriculum epic.
- Scripts: `"test:unit": "vitest run --project unit"`, `"test:tuning": "vitest run --project tuning"`; insert `vitest run --project tuning &&` before `tsc --noEmit` in `build` and `build:single`. The `npm run gen &&` prefix of ADR-0006 §6 is added by the story that creates `tools/gen.mjs` (build chain added step by step, owner decision 2026-12-21).
- `engine.levels` is an array of `{ name, N, maxLossCp, blunderChance, depth }`.
- Initial values are copied from each GDD's Constants table; after this story `tuning.json` is the live value and the GDD keeps the rationale.
- `tests/fixtures/tuning.ts` never reads `tuning.json`; a tuner's edit can never break a unit test.
- `main.ts` does not pass sections to factories yet (no module factories exist); each later module story wires its own section.

---

## Out of Scope

- Story 005: `validateTuning`, `LIMITS`, `CONSTRAINTS`
- Curriculum epic: the `content` Vitest project and `gen`
- Each module epic: passing its section into `createX({ tuning })`

---

## Files

- `data/tuning/tuning.json`
- `src/foundation/shared-types/tuning.ts`
- `src/foundation/shared-types/index.ts`
- `src/app/main.ts`
- `vite.config.ts`
- `package.json`
- `tests/fixtures/tuning.ts`
- `tests/tuning/tuning.test.ts`
- `tests/unit/tuning/make-tuning.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-006 Tuning data + gate** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/tuning/tuning.test.ts` and `tests/unit/tuning/make-tuning.test.ts` passing; the bad-value build failure observed and recorded in the story's completion notes

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`, `production/epics/foundation-infrastructure/story-005-tuning-validator.md`
- Unlocks: None within this epic (every module story that reads a tuning section)
