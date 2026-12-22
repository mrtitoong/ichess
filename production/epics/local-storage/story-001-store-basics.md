# Story 001: Backend interface, namespaces and basic operations

> **Epic**: Local Storage
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

First code in `foundation/storage`: the `Storage` API over a small `StorageBackend` interface, with an in-memory fake backend for Vitest. Records are stored as a JSON string inside an envelope `{ v, writtenAt, data }`, one record per `ns/key`.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard); ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: Fixed namespaces `mastery`, `mistakelog`, `meta`, `settings`; stored value `{ id, ns, json }` with `id = ns/key` and `json = JSON.stringify({ v, writtenAt, data })`; `storage` is built on a `StorageBackend` (`getAllByNs`, `put`, `delete`, `acquirePrimaryLock`, `requestPersist`), faked in unit tests.
**ADR Version**: ADR-0005 2026-12-11; ADR-0001 2026-12-17

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: The engine reference covers none of IndexedDB, Web Locks or `navigator.storage`; unit tests never touch them (fake backend only). Real browser behaviour is story 006.

**Control Manifest Rules (this layer)**:
- Required: build `storage` on a `StorageBackend` interface; unit tests use an in-memory fake
- Required: store `{ id, ns, json }` with `json = JSON.stringify({ v, writtenAt, data })`
- Required: identity constants (lock, database and store names, `durability`) in `src/foundation/storage/constants.ts`
- Forbidden: inspecting `data`; structured-clone values instead of the JSON string; an IndexedDB wrapper library

---

## Acceptance Criteria

*From GDD `design/gdd/local-storage.md`, scoped to this story:*

- [ ] AC 1: **GIVEN** kho `ready`, **WHEN** `put('mastery','L1',{a:1})` rồi `loadAll('mastery')`, **THEN** `put` trả `ok`; `loadAll` trả đúng một bản ghi khóa `L1`, `data` = `{a:1}`, kèm `v` = phiên bản đã khai báo và một `writtenAt`.
- [ ] AC 2: **GIVEN** kho `ready`, **WHEN** `put('foo','k',{})` và `loadAll('foo')`, **THEN** cả hai bị từ chối với `unknown-namespace`, có một dòng log, `mastery` không đổi.
- [ ] AC 3: **GIVEN** `L1` có `{a:1}`, **WHEN** `put('mastery','L1',{a:2})` rồi `put('mastery','L1',{a:3})`, **THEN** `loadAll` trả `{a:3}`.
- [ ] AC 4: **GIVEN** `L1` và `L2` tồn tại, **WHEN** `remove('mastery','L1')`, **THEN** trả `ok`, `loadAll` chỉ còn `L2`.

---

## Implementation Notes

*Derived from ADR-0005 §1, §7 and Key Interfaces:*

- `Storage { open; loadAll; put; remove; status; registerSchema; tabGuard }`, `Namespace`, `StorageStatus`, `PutFailure` as in ADR-0005 Key Interfaces. `createStorage(deps)` from `src/foundation/storage/index.ts`.
- `writtenAt` comes from an injected clock (no `Date.now()` inside the module, for deterministic tests).
- `registerSchema(ns, version, upgrade)` declares `v`; upgrade behaviour is story 004.
- `StorageStatus` is exported from `shared-types` if another module needs it (the `storage-status` event payload, story 003).

---

## Out of Scope

- Story 002: write failures; story 003: `open()`; story 004: corruption and versions; story 006: IndexedDB backend

---

## Files

- `src/foundation/storage/index.ts`
- `src/foundation/storage/storage.ts`
- `src/foundation/storage/constants.ts`
- `src/foundation/storage/types.ts`
- `tests/unit/storage/fake-backend.ts`
- `tests/unit/storage/store-basics.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-001 Backend interface, namespaces and basic operations** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/storage/store-basics.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`, `production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md`
- Unlocks: every other story in this epic
