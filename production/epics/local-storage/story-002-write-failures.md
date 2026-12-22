# Story 002: Write failures and degraded status

> **Epic**: Local Storage
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

A write either lands whole or not at all, a failure is reported once and never retried, and the store's status tracks which keys failed so it returns to `ready` only when every failed key has been written again.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard)
**ADR Decision Summary**: Each `put`/`remove` is one transaction with one request; `QuotaExceededError` maps to `failed('quota')`, other errors to `failed('io')`; both move the store to `degraded` and add the key to the failed-keys set; `storage` never retries.
**ADR Version**: 2026-12-11

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Fake backend simulates quota and mid-write failure; real quota behaviour is story 007.

**Control Manifest Rules (this layer)**:
- Required: one transaction and one request per `put`/`remove`; quota → `failed('quota')`, other → `failed('io')`
- Forbidden: retrying a failed write; batching records in one transaction

---

## Acceptance Criteria

*From GDD `design/gdd/local-storage.md`, scoped to this story:*

- [ ] AC 5: **GIVEN** kho giả làm hỏng lần ghi giữa chừng, **WHEN** `put('mastery','L1',{a:2})` khi `L1` có `{a:1}`, **THEN** trả `failed`; lần `loadAll` sau trả `{a:1}` (không có dữ liệu nửa vời).
- [ ] AC 6: **GIVEN** `ready` và kho giả báo hết dung lượng, **WHEN** `put`, **THEN** trả `failed(quota)`, `status()` = `degraded`, hệ không tự ghi lại (kho giả nhận đúng 1 lần ghi).
- [ ] AC 7: **GIVEN** `degraded` do khóa K1, **WHEN** `put` K1 thành công, **THEN** `status()` = `ready`. **GIVEN** K1 và K2 cùng ghi thất bại, **WHEN** chỉ `put` K2 thành công, **THEN** `status()` vẫn `degraded`.
- [ ] AC 9: **GIVEN** `opening`, **WHEN** `put`, **THEN** trả `failed(not-ready)`, trạng thái không thành `degraded`.

---

## Implementation Notes

*Derived from ADR-0005 §2:*

- The fake backend models an atomic transaction: a failed write leaves the old record.
- Status changes emit `storage-status` once story 003 adds the event; this story only sets the status.

---

## Out of Scope

- Story 003: `open()` and the status event
- Story 007: real quota in a browser

---

## Files

- `src/foundation/storage/storage.ts`
- `tests/unit/storage/write-failures.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-002 Write failures and degraded status** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/storage/write-failures.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/local-storage/story-001-store-basics.md`
- Unlocks: None
