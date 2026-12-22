# Story 005: String file checks and the content project

> **Epic**: i18n
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Rules `tsc` cannot see: key form, registered and unique prefixes, keys in the right file, empty `vi` values, secondary languages, template syntax, and the `⟦` character. They run on the real data in the Vitest `content` project, and each has a failing fixture in the `unit` project.

**GDD**: `design/gdd/i18n.md`
**Requirement**: `TR-i18n-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types; ADR-0006: Curriculum data format, loading and build-time checks
**ADR Decision Summary**: File and data checks run on real data in the Vitest `content` project; failing fixtures are ordinary unit tests. Errors fail the build; warnings (unused `vi` key, secondary language missing a key) are printed. `prefixes.json` is an array so duplicates are detectable.
**ADR Version**: ADR-0007 2026-12-11; ADR-0006 2026-12-11

**Engine**: Web (Vitest 5.0.5) | **Risk**: MEDIUM
**Engine Notes**: Vitest 5 `projects` measured in the ADR-0006 spike.

**Control Manifest Rules (this layer)**:
- Required: string files `data/i18n/<lang>/<prefix>.json`, flat full keys, one prefix per file; `prefixes.json` an array; plural `other` required; checks use the shared `template.js`
- Forbidden: `⟦` in a string file

---

## Acceptance Criteria

*From GDD `design/gdd/i18n.md` and ADR-0007 Validation Criteria, scoped to this story:*

- [ ] AC 17 + Validation 4, 7: **GIVEN** lần lượt: khóa có chữ hoa; tiền tố chưa đăng ký; hai hệ đăng ký trùng tiền tố; giá trị rỗng trong `vi`; khóa chỉ có ở ngôn ngữ phụ; ngoặc nhọn không cân, **THEN** mỗi lần build thất bại và báo đúng lỗi. Also a failing fixture for each other error of ADR-0007 §5 (key in the wrong file, plural without `other`, family with mixed parameter sets, parameter in a data-key string, `⟦` in a string file).
- [ ] AC 15 (secondary part): **GIVEN** a secondary language whose `replay.progress` is "Nước {k}" or "Nước {k}/{n}/{m}" while `vi` declares {k, n}, **THEN** the content check fails.
- [ ] AC 16: **GIVEN** `vi` có một khóa không ai dùng, **THEN** build qua và cảnh báo nêu khóa đó.
- [ ] AC 18: **GIVEN** ngôn ngữ phụ thiếu 3 khóa có trong `vi`, **THEN** build qua và cảnh báo 3 khóa đó.

---

## Implementation Notes

*Derived from ADR-0007 §5, ADR-0006 §6 and owner decision 2026-12-21:*

- **Owner decision 2026-12-21:** this story creates the `content` Vitest project (third `projects` entry beside `unit` and `tuning`) and the content check entry `tools/content/check.mjs` running only the i18n file checks. The curriculum epic later adds the lesson checks, `--release` handling and `build-index.mjs` into the same project and script.
- Insert the content check into `build` at the position ADR-0006 §6 gives (after `gen`, before the tuning gate).
- Unused-key scan: regex over `src/` for key-shaped literals and family prefixes plus all data keys; warning only.
- Published/draft lesson key checks (GDD AC 13) belong to the curriculum epic.

---

## Out of Scope

- Curriculum epic: GDD AC 13 (lesson keys), ADR-0007 Validation 6 (draft lesson strings absent from `dist/`)

---

## Files

- `vite.config.ts` (`content` project)
- `package.json` (`test:content`, `build`)
- `tools/content/check.mjs`
- `tests/content/i18n-files.test.ts`
- `tests/unit/i18n/file-checks.test.ts`
- `tests/unit/i18n/fixtures/files/**`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **I18N-005 String file checks and the content project** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/i18n/file-checks.test.ts` and `tests/content/i18n-files.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/i18n/story-004-generated-key-types.md`, `production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md`
- Unlocks: None
