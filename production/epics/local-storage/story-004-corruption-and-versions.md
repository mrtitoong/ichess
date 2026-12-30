# Story 004: Corrupt records and schema versions

> **Epic**: Local Storage
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-30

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
- `src/foundation/storage/open.ts`
- `src/foundation/storage/types.ts`
- `tests/unit/storage/corruption-and-versions.test.ts`

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-004 Corrupt records and schema versions** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/storage/corruption-and-versions.test.ts` — must exist and pass

**Status**: [x] Created, passing 2026-12-30

---

## Dependencies

- Depends on: `production/epics/local-storage/story-001-store-basics.md`
- Unlocks: `production/epics/local-storage/story-005-schema-edges-and-format.md`

## Completion Notes
**Completed**: 2026-12-30
**Criteria**: 4/4 passing (none deferred)
**Deviations**: Advisory: `loadAll` before `open()` still writes upgrades back, and the same path would write from a second tab (LS-006 must stop it). `open.ts` and `types.ts` were added to `## Files` during implementation.
**Test Evidence**: `tests/unit/storage/corruption-and-versions.test.ts`
**Reviewed by**: /code-review (run in session 2026-12-30: approved with suggestions, applied; the fixes were not re-reviewed)
**Run result**: N/A, no app code calls the store yet, so nothing on screen changes

## Calls beyond the design
- Callers must await `loadAll` before the first write to a namespace; the store does not enforce it (`types.ts`) · kept 2026-12-30
- `v` must be a whole number of at least 1, else the record is corrupt (`schema.ts`) · kept 2026-12-30
- A missing `writtenAt` is still readable; a higher `v` with no `data` is corrupt, not newer (`schema.ts`) · kept 2026-12-30
- A namespace with no declared schema counts as version 1 (`schema.ts`) · kept 2026-12-30
- An async upgrade step, or a result with no JSON form, makes the record corrupt (`schema.ts`, `storage.ts`) · kept 2026-12-30
- `registerSchema` throws a `TypeError` for an invalid version (`storage.ts`) · kept 2026-12-30
- Read-only lasts until reload, and corrupt keys are still listed for a newer namespace (`storage.ts`) · kept 2026-12-30
- Write-back stamps the current `writtenAt`; `loadAll` waits for it and returns the record as stored (`storage.ts`) · kept 2026-12-30
- A key saved or removed during a read is not written back, though that read still returns its old value (`storage.ts`) · kept 2026-12-30
- The persistence record uses the declared version of `meta`; no request when `meta` is newer (`storage.ts`, `open.ts`) · kept 2026-12-30
