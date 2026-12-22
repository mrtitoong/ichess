# Story 003: Missing keys, fallback and the dev marker

> **Epic**: i18n
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

A learner must never see a raw key. In production a missing key renders as nothing and is logged once; in development it renders as `⟦key⟧` so authors notice. The dev behaviour is injected by `app`, so Vite can strip it from production.

**GDD**: `design/gdd/i18n.md`
**Requirement**: `TR-i18n-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types
**ADR Decision Summary**: Lookup: current language → `vi` → missing. Missing in production returns `''` and logs `missing-i18n-key` once per key per session; in dev returns `⟦key⟧`. Invalid keys log `invalid-i18n-key`. The marker lives in `src/app/i18n-dev-marker.ts`; `app` passes `onMissing: import.meta.env.DEV ? devMarker : undefined`.
**ADR Version**: 2026-12-11

**Engine**: Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: MEDIUM
**Engine Notes**: Spike 2026-12-18: the `DEV` branch is absent from a production build under Vite 8.3.4.

**Control Manifest Rules (this layer)**:
- Required: look up current language, then `vi`, then missing; production returns `''` and logs once per key per session; dev returns `⟦key⟧`
- Required: inject the dev marker from `app`; the i18n module never reads `import.meta.env`
- Forbidden: `⟦` in a string file or in `dist/`

---

## Acceptance Criteria

*From GDD `design/gdd/i18n.md`, scoped to this story:*

- [ ] AC 7: **GIVEN** bản production, `x.y` không có trong `vi`, **WHEN** `t('x.y')` ba lần, **THEN** cả ba trả chuỗi rỗng, chỉ một dòng log `missing-i18n-key`.
- [ ] AC 8: **GIVEN** bản dev, cùng điều kiện, **THEN** trả `⟦x.y⟧`.
- [ ] AC 9: **GIVEN** ngôn ngữ đang dùng là `en` thử nghiệm, `en` thiếu `a.b`, `vi` có, **WHEN** `t('a.b')`, **THEN** trả chữ tiếng Việt, không có log thiếu khóa.
- [ ] AC 10: **GIVEN** `t('')`, `t(null)`, `t('A B')`, **THEN** không ném lỗi, trả rỗng (production), có log `invalid-i18n-key`.

---

## Implementation Notes

*Derived from ADR-0007 §1, §3:*

- AC 8 is tested by passing the real `devMarker` from `src/app/i18n-dev-marker.ts` as `onMissing`; AC 7 by omitting it.
- `app` wires `createI18n` in `src/app/main.ts` with the `import.meta.env.DEV` ternary at that call site.
- Removal of the marker from `dist/` is proven in story 006.

---

## Out of Scope

- Story 006: `check-dist.mjs`

---

## Files

- `src/foundation/i18n/i18n.ts`
- `src/app/i18n-dev-marker.ts`
- `src/app/main.ts`
- `tests/unit/i18n/missing-keys.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **I18N-003 Missing keys, fallback and the dev marker** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/i18n/missing-keys.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/i18n/story-001-lookup-and-params.md`
- Unlocks: `production/epics/i18n/story-006-gen-and-dist-check.md`
