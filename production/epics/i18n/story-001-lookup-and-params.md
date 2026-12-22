# Story 001: createI18n, lookup and parameters

> **Epic**: i18n
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

First code in `foundation/i18n`: the in-house `createI18n` with key lookup and `{name}` parameters, built on the one shared template tokenizer that the build checks will also use.

**GDD**: `design/gdd/i18n.md`
**Requirement**: `TR-i18n-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types; ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: `createI18n({ lang, tables, onMissing, log })`, generic over its parameter map so unit tests use their own keys. Parameters `{name}` become `String(value)`; a missing parameter makes the whole string missing (`missing-i18n-param`); extra parameters are ignored; a non-integer number logs `i18n-param-type`. Templates are read by one tokenizer in `src/foundation/i18n/template.js`.
**ADR Version**: ADR-0007 2026-12-11; ADR-0001 2026-12-17

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: MEDIUM
**Engine Notes**: No post-cutoff API. `template.js` is plain JS with JSDoc so `tools/` scripts can import it.

**Control Manifest Rules (this layer)**:
- Required: parse templates with the one shared tokenizer `src/foundation/i18n/template.js` in both runtime and build checks
- Required: i18n is a Foundation leaf; it never reads `import.meta.env`
- Forbidden: an i18n library; a backslash escape

---

## Acceptance Criteria

*From GDD `design/gdd/i18n.md`, scoped to this story:*

- [ ] AC 1: **GIVEN** `vi` có `a.b` = "Xin chào", **WHEN** `t('a.b')`, **THEN** trả "Xin chào".
- [ ] AC 2: **GIVEN** `replay.progress` = "Nước {k}/{n}", **WHEN** `t('replay.progress', {k:2, n:4})`, **THEN** trả "Nước 2/4".
- [ ] AC 3: **GIVEN** cùng khóa, **WHEN** `t('replay.progress', {k:2})` ở bản production, **THEN** trả chuỗi rỗng và đúng một dòng log `missing-i18n-param`; **WHEN** truyền `{k:2, n:4, x:9}`, **THEN** trả "Nước 2/4".
- [ ] AC 5: **GIVEN** tham số `{x: 1.5}`, **THEN** chữ chứa "1.5" và có log `i18n-param-type`.

---

## Implementation Notes

*Derived from ADR-0007 §1, §3 and Key Interfaces:*

- `I18n { t; tData; lang }`; `tData(key: string)` for data keys (no parameters in data strings).
- "Production" in AC 3 means `onMissing` not injected (default returns `''`).
- `log` is injected; no global logger.

---

## Out of Scope

- Story 002: plurals and escapes; story 003: missing keys and dev marker; story 004: generated key types

---

## Files

- `src/foundation/i18n/index.ts`
- `src/foundation/i18n/i18n.ts`
- `src/foundation/i18n/template.js`
- `tests/unit/i18n/lookup-and-params.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **I18N-001 createI18n, lookup and parameters** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/i18n/lookup-and-params.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: every other story in this epic
