# Story 003: open(), timeout, persistence request and status event

> **Epic**: Local Storage
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-30

## Context

`open()` must always settle into a status so Home can mount: it races the backend against `open_timeout_ms`, asks once for persistent storage after a primary-tab open, and announces status changes on the bus.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard); ADR-0008: Tuning data and build-time constant checks; ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: Opening is an async race with `open_timeout_ms` (tuning section `storage`); a timeout gives `unavailable`; `open()` never rejects. After a primary-tab open, if `navigator.storage?.persist` exists and `meta` has no `persistAsked`, ask once and store `{ persistAsked, persisted }` in `meta`.
**ADR Version**: ADR-0005 2026-12-11; ADR-0008 2026-12-11; ADR-0001 2026-12-17

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: `persist()` is main-thread only; it may show a Firefox popup (accepted for MVP). Whether it actually prevents eviction is NOT SOURCEABLE; this story tests only the asking and recording.

**Control Manifest Rules (this layer)**:
- Required: never let `open()` reject; every failure becomes a `StorageStatus`
- Required: take `open_timeout_ms` and `lock_wait_ms` from `deps.tuning` (section `storage`)
- Required: call `navigator.storage.persist()` once after a primary-tab open; do not use `estimate()` for logic
- Required: add `storage-status` to `EventMap` (kebab-case key, deeply read-only payload) and emit it on each status change
- Guardrail: `open()` bounded by `open_timeout_ms` (5000 ms provisional, NOT SOURCEABLE)

---

## Acceptance Criteria

*From GDD `design/gdd/local-storage.md`, scoped to this story:*

- [ ] AC 8: **GIVEN** kho giả không mở được, **WHEN** khởi động, **THEN** `status()` = `unavailable`, `loadAll` trả rỗng, mọi `put` trả `failed`, không ném ngoại lệ.
- [ ] AC 28: **GIVEN** kho giả không bao giờ trả kết quả mở, **WHEN** quá `open_timeout_ms`, **THEN** `status()` = `unavailable`, `loadAll` trả rỗng và Màn hình chính rời trạng thái chờ. *(In this story: `open()` resolves `unavailable` and `storage-status` is emitted; Home's reaction is tested in the home-navigation epic.)*
- [ ] AC 19: **GIVEN** lần mở đầu tiên, trình duyệt giả trả "từ chối", **WHEN** khởi động, **THEN** hệ xin lưu lâu dài đúng một lần, `meta` ghi "từ chối", `status()` = `ready`; **WHEN** mở lần hai, **THEN** không xin lại (trừ khi `meta` mất).

---

## Implementation Notes

*Derived from ADR-0005 §3, §4 and ADR-0001 §4:*

- `EventMap['storage-status'] = { readonly status: StorageStatus }` (architecture.md §API Boundaries/events).
- The bus is injected; `storage` holds no global state.
- The primary-tab lock acquisition is behind `acquirePrimaryLock` on the backend; the fake grants it here. Its real behaviour is story 006.
- Timers come from an injected clock.

---

## Out of Scope

- Story 006: the Web Locks guard and `other-tab`
- Home-navigation epic: the Home banner and leaving the loading state (GDD AC 20, 28 UI side)

---

## Files

- `src/foundation/storage/storage.ts`
- `src/foundation/storage/open.ts`
- `src/foundation/storage/status.ts`
- `src/foundation/storage/types.ts`
- `src/foundation/storage/constants.ts`
- `src/foundation/shared-types/events.ts`
- `src/foundation/shared-types/storage-status.ts`
- `src/foundation/shared-types/index.ts`
- `tests/unit/storage/open-and-status.test.ts`
- `tests/unit/storage/make-deps.ts`
- `tests/unit/storage/fake-backend.ts`
- `tests/unit/storage/store-basics.test.ts`
- `tests/unit/storage/write-failures.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-003 open(), timeout, persistence request and status event** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/storage/open-and-status.test.ts` — must exist and pass

**Status**: [x] Created, passing 2026-12-30

---

## Dependencies

- Depends on: `production/epics/local-storage/story-001-store-basics.md`, `production/epics/foundation-infrastructure/story-003-event-bus.md`
- Unlocks: `production/epics/local-storage/story-006-indexeddb-and-tab-guard.md`

## Completion Notes
**Completed**: 2026-12-30
**Criteria**: 3/3 passing (none deferred; the Home side of AC 28 belongs to the home-navigation epic)
**Deviations**: Advisory: `StorageBackend` gains `open()`, which ADR-0005 §7 does not list. Advisory: `design/gdd/local-storage.md` Core Rule 4 gained an exception (owner decision 2026-12-30): a failed write of `meta/persistence` does not make the store `degraded` and is asked again next launch, so ADR-0005 §4 "not asked again" holds only once the answer is recorded.
**Test Evidence**: `tests/unit/storage/open-and-status.test.ts` (unit suite 446/446 on 2026-12-30; type check and `npm run smoke` pass)
**Reviewed by**: /code-review in the build session with a separate lead-programmer reviewer, no blocking finding (2026-12-30); the `meta/persistence` change was made after that review

## Calls beyond the design
- `open()` does not wait for the persistence answer (`storage.ts`, `start`) · kept 2026-12-30
- A `put`/`remove` while `unavailable` fails with reason `io` (`storage.ts`, `refusal`) · kept 2026-12-30
- A browser without the persist API is recorded as refused (`types.ts`, `requestPersist`) · kept 2026-12-30
- A failed write of `meta/persistence` is only logged (`open.ts`, `askPersistence`) · decided by owner 2026-12-30
