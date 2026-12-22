# Story 002: Plurals, escapes and plain text

> **Epic**: i18n
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Plural forms chosen with `Intl.PluralRules` (Vietnamese always uses `other`), the `{{` / `}}` escapes, and the guarantee that `t()` returns plain text that is never interpreted as HTML.

**GDD**: `design/gdd/i18n.md`
**Requirement**: `TR-i18n-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types
**ADR Decision Summary**: If `count` is not a finite number ≥ 0, use `other`; else `new Intl.PluralRules(lang).select(count)`, falling back to `other` of the same language. `{{` shows `{`, `}}` shows `}`; `{{{k}}}` reads as `{`, parameter `k`, `}`. `t()` returns plain text set with `textContent`.
**ADR Version**: 2026-12-11

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: MEDIUM
**Engine Notes**: Spike 2026-12-18: `Intl.PluralRules('vi')` returns `other` for every count in Node 24 and Chrome 159; tablets not measured. The design does not depend on the real `vi` categories.

**Control Manifest Rules (this layer)**:
- Required: a plural value is an object with `other` required and the count parameter named `count`; `{{` and `}}` escape braces
- Forbidden: `innerHTML` for text from `t`/`tData`; a backslash escape

---

## Acceptance Criteria

*From GDD `design/gdd/i18n.md` and ADR-0007 §3, scoped to this story:*

- [ ] AC 4: **GIVEN** khóa số nhiều `one` = "1 nước", `other` = "{count} nước" trong bộ chuỗi thử dùng quy tắc tiếng Anh, **WHEN** `count` lần lượt 1, 2, 0, -1, không truyền, **THEN** lần lượt "1 nước", "2 nước", "0 nước", dạng `other`, dạng `other`; **GIVEN** `vi`, **THEN** luôn dạng `other`.
- [ ] AC 6 (unit part): **GIVEN** tham số `{name: "<b>x</b>"}`, **THEN** chuỗi trả về chứa nguyên văn `<b>x</b>`. *(The on-screen screenshot is the home-navigation epic.)*
- [ ] ADR-0007 §3 escapes: `{{` → `{`, `}}` → `}`, `{{{k}}}` with `k = 1` → `{1}`; an unbalanced brace is reported as a tokenizer error.

---

## Implementation Notes

*Derived from ADR-0007 §3:*

- A form present in `vi` but missing in the current language is never borrowed from `vi`; only a wholly missing key falls back.
- The tokenizer error is the same one the build check (story 005) turns into a build failure.

---

## Out of Scope

- Home-navigation epic: AC 6 [UI] screenshot

---

## Files

- `src/foundation/i18n/i18n.ts`
- `src/foundation/i18n/template.js`
- `tests/unit/i18n/plurals-escapes.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **I18N-002 Plurals, escapes and plain text** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/i18n/plurals-escapes.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/i18n/story-001-lookup-and-params.md`
- Unlocks: None
