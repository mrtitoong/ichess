# Story 007: Browser edge cases: tab guard off, quota, corrupt record

> **Epic**: Local Storage
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Three real-browser behaviours the fake backend cannot prove: what happens without Web Locks (non-secure context), what a real quota failure looks like in IndexedDB, and that a hand-broken record is reported and left on disk.

**GDD**: `design/gdd/local-storage.md`
**Requirement**: `TR-local-storage-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard)
**ADR Decision Summary**: Without `navigator.locks` (or on `SecurityError`) the store opens `ready` with `tabGuard: 'off'` recorded in `meta` and the export (owner decision 2026-12-11, an exception to "exactly one primary tab"). `QuotaExceededError` is read from `transaction.error` on `error` and `abort`. Corrupt records are never deleted.
**ADR Version**: 2026-12-11

**Engine**: Web (Playwright 1.64.1, real Chrome) | **Risk**: HIGH
**Engine Notes**: Whether quota surfaces only as `abort` is from memory, unverified: this story is its check. `crypto.randomUUID` and `navigator.locks` are secure-context only.

**Control Manifest Rules (this layer)**:
- Required: if `navigator.locks` is missing or throws `SecurityError`, open `ready` with `meta` `tabGuard: 'off'`; feature-test every API
- Required: map `QuotaExceededError` (from `transaction.error` on both `error` and `abort`) to `failed('quota')`
- Forbidden: deleting a corrupt record; assuming an API exists

---

## Acceptance Criteria

*From ADR-0005 Validation Criteria 4-6, scoped to this story:*

- [ ] Validation 4: served over plain `http://` on a non-localhost host, or with `navigator.locks` deleted before boot: status `ready`, `tabGuard() === 'off'`, and `meta` records it.
- [ ] Validation 5: fill the store until a `put` fails: result `failed('quota')`, status `degraded`, the old record intact; the next successful write returns status to `ready`.
- [ ] Validation 6: write a record that is not valid JSON directly into IndexedDB; it appears in `corruptKeys` and is still on disk after `loadAll`.

---

## Implementation Notes

*Derived from ADR-0005 §2, §3:*

- Validation 4's export assertion belongs to the mistake-log epic (export file); here assert `meta` and `tabGuard()`.
- For Validation 5 choose a method that makes quota small enough to fill in a test (for example a browser launch flag or a CDP storage quota override); record the method. If no reliable method exists in Playwright 1.64.1, report it to the owner rather than faking the result.

---

## Out of Scope

- Mistake-log epic: `tabGuard` and `corruptEntries` in the export file

---

## Files

- `tests/integration/storage-edge.served.spec.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **LS-007 Browser edge cases** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/integration/storage-edge.served.spec.ts` passing under `npm run test:e2e`

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/local-storage/story-006-indexeddb-and-tab-guard.md`
- Unlocks: None
