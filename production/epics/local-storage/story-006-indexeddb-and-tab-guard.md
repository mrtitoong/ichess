# Story 006: IndexedDB backend and Web Locks tab guard

> **Epic**: Local Storage
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: L
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The production `StorageBackend`: IndexedDB database `ichess` v1 with one store `records`, and the primary-tab guard on `navigator.locks` with a bounded wait so a reload never locks itself out. The three tab checks passed in `prototypes/storage-lock-spike/` (Chrome 159, 2026-12-18) and now become real Playwright specs.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard); ADR-0002: Build, packaging and release
**ADR Decision Summary**: `navigator.locks.request('ichess-primary-tab', { signal }, cb)` with `signal` aborting after `lock_wait_ms`; `cb` returns a never-resolving promise; an `AbortError` means `other-tab` and nothing is written. Each `put`/`remove` is one `readwrite` transaction with `durability: 'strict'`, resolved on `complete`. Storage specs are `*.served.spec.ts`.
**ADR Version**: ADR-0005 2026-12-11 (spike 2026-12-18); ADR-0002 2026-12-10

**Engine**: Web (Playwright 1.64.1, real Chrome) | **Risk**: HIGH
**Engine Notes**: MDN does not say a held lock is released on abrupt tab close; the spike showed it on Chrome 159 only (crash, CDP `Page.crash`, abrupt close). Other browsers not measured. Quota failure may surface only as `abort` (read `transaction.error` on both events).

**Control Manifest Rules (this layer)**:
- Required: database `ichess` version 1, store `records` (key path `id`), index `by-ns`; one transaction per write with `durability: 'strict'`; wrap `db.transaction()` for a synchronous throw
- Required: primary-tab guard with a bounded wait of `lock_wait_ms` (< `open_timeout_ms`), callback returning a never-resolving promise
- Required: let only `storage` touch `indexedDB`, `navigator.locks`, `navigator.storage`; name these specs `*.served.spec.ts`
- Forbidden: localStorage plus a heartbeat; `ifAvailable` for the lock; an IndexedDB wrapper library; never import from `prototypes/`

---

## Acceptance Criteria

*From GDD `design/gdd/local-storage.md` (AC 16-18) and ADR-0005 Validation 1-3, scoped to this story:*

- [ ] AC 16 (status part): **GIVEN** ứng dụng mở ở tab A, **WHEN** mở tab B, **THEN** B có trạng thái `other-tab`; trong 60 giây thao tác ở B, kho không nhận lần ghi nào (so dữ liệu kho trước/sau). *(The blocked screen itself is GDD AC 21, home-navigation epic.)*
- [ ] AC 17 + Validation 1: **GIVEN** tab A là tab chính và bị đóng, **WHEN** tải lại tab B, **THEN** B thành `ready`. **GIVEN** tab A bị dừng đột ngột (crash / CDP `Page.crash` / đóng không có unload), **WHEN** mở tab mới, **THEN** tab mới thành `ready`, không kẹt ở `other-tab`.
- [ ] AC 18 + Validation 2: **GIVEN** không tab nào mở, **WHEN** mở hai tab cùng lúc (20 lần lặp), **THEN** mỗi lần có đúng một tab `ready` và một tab `other-tab`.
- [ ] Validation 3: reload the primary tab 20 times in a row; every reload reaches `ready`, never `other-tab`.

---

## Implementation Notes

*Derived from ADR-0005 §1-3:*

- `onversionchange` closes the connection.
- The lock request is deliberately not awaited (comment the exception at the call).
- If `navigator.locks` is missing or `request` throws `SecurityError`, open `ready` with `tabGuard: 'off'` in `meta` (checked in story 007).
- The test needs a way to read status from the page (a test hook or visible marker); choose one that does not ship a debug path in production, and record it.
- AC 16's "60 seconds" is a GDD estimate; keep it, or raise with the owner if it makes the suite too slow.

---

## Out of Scope

- Story 007: `tabGuard` off, quota fill, hand-written corrupt record
- Home-navigation epic: blocked screen and banner (GDD AC 20, 21)

---

## Files

- `src/foundation/storage/indexeddb-backend.ts`
- `src/foundation/storage/constants.ts`
- `src/app/main.ts`
- `tests/integration/storage-tabs.served.spec.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-006 IndexedDB backend and Web Locks tab guard** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/integration/storage-tabs.served.spec.ts` passing under `npm run test:e2e`

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/local-storage/story-003-open-and-status.md`, `production/epics/foundation-infrastructure/story-004-playwright-projects.md`
- Unlocks: `production/epics/local-storage/story-007-browser-edge-cases.md`
