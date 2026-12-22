# Story 006: gen script and the dist marker check

> **Epic**: i18n
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Wires i18n into the build: every script that runs `tsc`, Vite or Vitest first runs `gen`, and both production builds end by scanning their output for the dev marker `⟦`, so a misconfigured build can never ship raw keys.

**GDD**: `design/gdd/i18n.md`
**Requirement**: `TR-i18n-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types; ADR-0006: Curriculum data format, loading and build-time checks; ADR-0002: Build, packaging and release
**ADR Decision Summary**: `tools/gen.mjs [--include-drafts]` runs the generators; `dev` calls `gen --include-drafts`, every other `tsc`/Vite/Vitest script calls `gen` first. `tools/i18n/check-dist.mjs <folder>` fails on `⟦` or its escaped form; `build` ends with it on `dist/`, `build:single` on `dist-single/`.
**ADR Version**: ADR-0007 2026-12-11; ADR-0006 2026-12-11; ADR-0002 2026-12-10

**Engine**: Web (Vite 8.3.4) | **Risk**: MEDIUM
**Engine Notes**: Spike 2026-12-18: a build with `DEV` forced true was caught by the marker check (Vite 8.3.4 emitted the raw `⟦`); the escape check stays as insurance.

**Control Manifest Rules (this layer)**:
- Required: every npm script that runs `tsc`, Vite or Vitest runs `gen` first; end `build` with `check-dist.mjs dist` and `build:single` with `check-dist.mjs dist-single`
- Forbidden: an inline `VAR=value` prefix in `package.json`

---

## Acceptance Criteria

*From GDD `design/gdd/i18n.md` and ADR-0007 Validation Criteria, scoped to this story:*

- [ ] AC 19 + Validation 5: **GIVEN** cấu hình build production có cờ dev (`DEV` forced true), **THEN** build thất bại at `check-dist.mjs`.
- [ ] Validation 5: a normal `build` and `build:single` pass, and neither `dist/` nor `dist-single/` contains `⟦` or its escaped form; in `dev`, a missing key shows `⟦key⟧`.
- [ ] `tools/gen.mjs` runs `gen-keys.mjs` (forwarding `--include-drafts`), and `gen` prefixes `dev`, `test:unit`, `test:tuning`, `test:content`, `build` and `build:single` as ADR-0006 §6 lists them; a fresh clone with no generated files builds.

---

## Implementation Notes

*Derived from ADR-0007 §6, §7 and owner decisions 2026-12-21:*

- **Build chain added step by step (owner decision 2026-12-21):** `gen.mjs` here calls only `gen-keys.mjs`; the curriculum epic adds `build-index.mjs` to it. The full order of `build` is ADR-0006 §6 (as amended by ADR-0007 and ADR-0008); keep it.
- How to force `DEV` true in a production build for AC 19 is not fixed by the ADR (the spike forced it); choose a method without inline env prefixes and record it.
- Generated files are git-ignored or committed: not decided by the ADR; follow whatever story 004 chose and keep it consistent.

---

## Out of Scope

- Curriculum epic: `build-index.mjs`, lesson string imports, `--release`

---

## Files

- `tools/gen.mjs`
- `tools/i18n/check-dist.mjs`
- `package.json`
- `tests/unit/i18n/check-dist.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **I18N-006 gen script and the dist marker check** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/unit/i18n/check-dist.test.ts` passing (marker and escaped marker fail, clean folder passes); the forced-DEV build failure recorded in the completion notes

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/i18n/story-003-missing-keys-and-dev-marker.md`, `production/epics/i18n/story-004-generated-key-types.md`
- Unlocks: None
