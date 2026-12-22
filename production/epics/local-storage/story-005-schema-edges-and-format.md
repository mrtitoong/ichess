# Story 005: Schema edge cases, raw format and typed backend

> **Epic**: Local Storage
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The remaining schema cases (a gap in the upgrade chain, a write-back that fails after a successful upgrade) and two format guarantees: the raw store is readable without any caller's code (for Alpha sync), and the backend interface type-checks without `any`.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard)
**ADR Decision Summary**: The JSON-string envelope is exactly the format Alpha sync will read (GDD rule 12); a failed write after an upgrade moves the store to `degraded` but still returns the upgraded data.
**ADR Version**: 2026-12-11

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: ADR-0005 Validation 8: a typed stub of the backend compiles under TS 7 without `any` casts.

**Control Manifest Rules (this layer)**:
- Required: store `{ id, ns, json }`; never inspect `data`
- Forbidden: retrying a failed write

---

## Acceptance Criteria

*From GDD `design/gdd/local-storage.md` and ADR-0005 Validation Criteria, scoped to this story:*

- [ ] AC 14: **GIVEN** bản ghi `v` = 1, ứng dụng `v` = 3, chỉ khai báo bước 2→3, **WHEN** `loadAll`, **THEN** bản ghi đó nằm trong danh sách khóa hỏng.
- [ ] AC 15: **GIVEN** nâng cấp thành công nhưng ghi lại thất bại, **WHEN** `loadAll`, **THEN** vẫn trả dữ liệu đã nâng cấp, `status()` = `degraded`; mở lại với cùng đầu vào cho cùng kết quả.
- [ ] AC 23: **GIVEN** kho có bản ghi ở `mastery` và `mistakelog`, **WHEN** đọc toàn bộ kho ở dạng thô, **THEN** mỗi bản ghi có đủ không gian tên, khóa, `v`, `writtenAt`, `data` và đọc được mà không cần mã của hệ gọi.
- [ ] ADR-0005 Validation 8: a typed stub of `StorageBackend` compiles with the project's `tsc` (TypeScript 7) without `any` casts.

---

## Implementation Notes

*Derived from ADR-0005 §1, §2:*

- AC 23 reads the fake backend's raw rows and parses them with plain `JSON.parse`, with no `storage` code.

---

## Out of Scope

- Story 006-007: real browser backend

---

## Files

- `src/foundation/storage/schema.ts`
- `tests/unit/storage/schema-edges-and-format.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-005 Schema edge cases, raw format and typed backend** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/storage/schema-edges-and-format.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/local-storage/story-004-corruption-and-versions.md`
- Unlocks: None
