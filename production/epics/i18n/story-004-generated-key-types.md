# Story 004: Generated key types and tables

> **Epic**: i18n
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Turns the `vi` string files into TypeScript so `tsc` rejects an unknown key, a missing parameter or a family member without a string. The same generator also writes the imports of the non-lesson tables, so `app` never lists string files by hand.

**GDD**: `design/gdd/i18n.md`
**Requirement**: `TR-i18n-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types; ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: `tools/i18n/gen-keys.mjs` reads `data/i18n/vi/*.json` (not `lesson/`) and writes `src/foundation/i18n/generated/keys.generated.ts` with `I18nParams` and `I18nKey`; `t<K extends I18nKey>(key, ...params)` makes wrong keys and parameter sets `tsc` errors. Dynamic families use a template literal over a closed union.
**ADR Version**: ADR-0007 2026-12-11; ADR-0001 2026-12-17

**Engine**: Web (TypeScript 7.0.2) | **Risk**: MEDIUM
**Engine Notes**: Spike 2026-12-18: 513 keys type-check in 0.64 s, 5013 keys in 0.54 s; unknown key, missing/wrong/extra parameter and a family member without a key all fail `tsc`. For an unknown key the `tsc` message is about argument count; the error location is the call site with the literal key (satisfies AC 12).

**Control Manifest Rules (this layer)**:
- Required: call `t` with a literal key or a template literal over a closed union type
- Required: import `data/**/*.json` only from `src/app/**` or a `generated/` folder
- Forbidden: a regex scan of `t('…')` as the key check; a concatenated `string` key

---

## Acceptance Criteria

*From GDD `design/gdd/i18n.md` and ADR-0007 Validation Criteria, scoped to this story:*

- [ ] AC 12 + Validation 2: **GIVEN** code tham chiếu `game.start` mà `vi` không có, **THEN** build thất bại (`tsc` error at the call with `game.start`).
- [ ] AC 15 (`vi` part) + Validation 2: **GIVEN** `replay.progress` = "Nước {k}/{n}", **WHEN** code calls `t('replay.progress', { k: 2 })` or passes an extra `{ m }` in a literal, **THEN** `tsc` fails.
- [ ] AC 14 + Validation 3: **GIVEN** họ khóa `result.reason.` over the union {`checkmate`, `stalemate`} and `vi` lacks `result.reason.stalemate`, **THEN** `tsc` fails; building the key from an unconstrained `string` also fails.
- [ ] `tables.generated.ts` (owner decision 2026-12-21) imports every non-lesson `data/i18n/vi/<prefix>.json` and is what `app` passes to `createI18n`; Validation 8: with a 500-key generated file, type-check time stays under 10 s on the dev machine.

---

## Implementation Notes

*Derived from ADR-0007 §2, §4 and owner decisions 2026-12-21:*

- **Owner decision 2026-12-21:** the non-lesson `vi` tables are imported by a generated file `src/foundation/i18n/generated/tables.generated.ts`, written by `gen-keys.mjs`, not by `app` by hand. This settles the open point ADR-0001 §2 left to ADR-0007; propose a one-line amendment to ADR-0007 recording it.
- `tsc` negative cases live as fixture files type-checked in a test (for example via `tsc --noEmit -p` on a fixture tsconfig) so they never sit in `src/`.
- Start `data/i18n/prefixes.json` with the GDD prefix table (array form) and a minimal `vi` file per prefix needed so far; later epics add their strings.
- `gen-keys.mjs` runs in `tools/gen.mjs` (story 006).
- Whether generated files are committed or git-ignored is not decided by the ADRs; choose here (ADR-0006 §6 regenerates before every script, so git-ignored works) and record it; story 006 follows the choice.

---

## Out of Scope

- Story 005: file rules on the data; story 006: `gen.mjs` and script wiring

---

## Files

- `tools/i18n/gen-keys.mjs`
- `src/foundation/i18n/generated/keys.generated.ts` (generated)
- `src/foundation/i18n/generated/tables.generated.ts` (generated)
- `data/i18n/prefixes.json`
- `data/i18n/vi/*.json`
- `src/app/main.ts`
- `tests/unit/i18n/key-types.test.ts`
- `tests/unit/i18n/fixtures/**`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **I18N-004 Generated key types and tables** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/unit/i18n/key-types.test.ts` passing (runs the `tsc` negative fixtures); timing for Validation 8 recorded in the completion notes

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/i18n/story-001-lookup-and-params.md`
- Unlocks: `production/epics/i18n/story-005-string-file-checks.md`, `production/epics/i18n/story-006-gen-and-dist-check.md`
