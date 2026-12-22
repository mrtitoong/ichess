# Story 004: Corrupt records and schema versions

> **Epic**: Local Storage
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Records that cannot be parsed are reported but never deleted. Each namespace declares its schema version; older records are upgraded and written back, and a record newer than the app makes the whole namespace read-only so an old app never damages newer data.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard)
**ADR Decision Summary**: `loadAll(ns)` parses each `json`, drops unreadable ones into `corruptKeys`, then applies the schema rules: equal → return; older → run `upgrade` and write back; newer → namespace read-only (`state: 'newer-version'`). Schema evolution lives in the envelope `v`, never in IndexedDB versions.
**ADR Version**: 2026-12-11

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Fake backend only.

**Control Manifest Rules (this layer)**:
- Required: never raise the database version in the MVP; evolve schemas through the envelope `v`
- Forbidden: deleting a corrupt record; inspecting `data`

---

## Acceptance Criteria

*From GDD `design/gdd/local-storage.md`, scoped to this story:*

- [ ] AC 10: **GIVEN** `mastery` có `L1` hợp lệ, `L2` là chuỗi không phân tích được, `L3` thiếu `v`, **WHEN** `loadAll('mastery')`, **THEN** trả `L1` và danh sách khóa hỏng `[L2, L3]`; `L2`, `L3` vẫn còn trong kho giả.
- [ ] AC 11: **GIVEN** `mastery` khai báo `v` = 2 với bước 1→2 thêm `b:0`, kho có `L1` ở `v` = 1, **WHEN** `loadAll`, **THEN** trả `L1` có `b:0`, và kho giả nhận một lần ghi `L1` ở `v` = 2.
- [ ] AC 12: **GIVEN** ứng dụng `v` = 2, kho có `L1` ở `v` = 3, **WHEN** `loadAll('mastery')`, **THEN** trả `newer-version` và không bản ghi nào; `put('mastery', …)` và `remove` trả `failed(read-only)`; `L1` vẫn `v` = 3; `mistakelog` vẫn ghi được.
- [ ] AC 13: **GIVEN** `L1` ở `v` = 1 và `L2` ở `v` = 3, ứng dụng `v` = 2, **WHEN** `loadAll`, **THEN** cả không gian tên `read-only`, không trả bản ghi nào.

---

## Implementation Notes

*Derived from ADR-0005 §1 and Implementation Guidelines:*

- Schema steps must be idempotent (GDD Edge Cases).
- The upgrade step function receives `(from, data)` and returns the new data; `storage` never inspects the content itself.

---

## Out of Scope

- Story 005: missing steps, failed write-back after upgrade

---

## Files

- `src/foundation/storage/schema.ts`
- `src/foundation/storage/storage.ts`
- `tests/unit/storage/corruption-and-versions.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-004 Corrupt records and schema versions** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/storage/corruption-and-versions.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/local-storage/story-001-store-basics.md`
- Unlocks: `production/epics/local-storage/story-005-schema-edges-and-format.md`
