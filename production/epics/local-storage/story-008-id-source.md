# Story 008: IdSource

> **Epic**: Local Storage
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-21

## Context

`gameId` (ai-opponent) and `deviceId` (mistake-log) need unique ids. ADR-0005 §6 puts id generation in a small `IdSource` that `app` builds and injects, separate from `storage`, so tests can inject a fixed sequence.

**GDD**: `design/gdd/local-storage.md` (ids consumed per `ai-opponent.md` and `mistake-log.md` rule 9)
**Requirement**: none in the TR registry (former ADR #10, merged into ADR-0005 §6); traced to ADR-0005 §6
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard)
**ADR Decision Summary**: `IdSource { newId(): string }` built by `app`: `crypto.randomUUID()` when present, otherwise a v4-shaped id from `crypto.getRandomValues`; injected into `ai-opponent` and `mistake-log`. Not part of `storage`; no new module edge.
**ADR Version**: 2026-12-11

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: `crypto.randomUUID` is secure-context only [S]; availability of `getRandomValues` outside secure contexts is from memory, unverified (ADR-0005 Verification Required 8).

**Control Manifest Rules (this layer)**:
- Required: build ids with an `IdSource` made by `app` (`crypto.randomUUID()` when present, else v4 from `crypto.getRandomValues`); feature-test `crypto.randomUUID`
- Forbidden: creating a module instance outside `src/app/`

---

## Acceptance Criteria

*From ADR-0005 §6, scoped to this story:*

- [ ] With `crypto.randomUUID` present, `newId()` returns its value; with it absent, `newId()` returns a v4-shaped id (`xxxxxxxx-xxxx-4xxx-[89ab]xxx-xxxxxxxxxxxx`) built from an injected `getRandomValues`.
- [ ] The production `IdSource` is built only in `src/app/main.ts`; unit tests can inject a fixed sequence, and two calls never return the same id in a 10 000-call run with real `crypto`.

---

## Implementation Notes

*Derived from ADR-0005 §6:*

- Where the factory lives is not fixed by the ADR beyond "built by `app`"; keep it in `src/app/` (for example `src/app/id-source.ts`) so no layer module gains a new dependency. Record the choice.
- Ids carry no meaning or personal data and are not security tokens.
- Verify `getRandomValues` availability over plain `http://` in story 007's non-secure run if convenient; otherwise note it as still unverified.

---

## Out of Scope

- ai-opponent and mistake-log epics: calling `newId()` and storing the ids

---

## Files

- `src/app/id-source.ts` — created (`createIdSource`, `IdSource`, `IdSourceDeps`)
- `src/app/main.ts` — modified (builds the one `IdSource` in `boot()`)
- `tests/unit/app/id-source.test.ts` — created (7 tests)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **LS-008 IdSource** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/app/id-source.test.ts` — must exist and pass

**Status**: [x] Created — tests/unit/app/id-source.test.ts

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: None

## Completion Notes
**Completed**: 2026-12-21
**Criteria**: 2/2 passing (none deferred)
**Deviations**: none. Still unverified: `getRandomValues` over plain `http://` (ADR-0005 Verification Required 8).
**Test Evidence**: `tests/unit/app/id-source.test.ts` (7 tests: randomUUID pass-through, v4 fallback with exact ids for fixed bytes, 10 000-call uniqueness on both paths with Node `crypto`, `createIdSource(` only in `src/app/main.ts`; watched failing with version bits 0x30)
**Reviewed by**: self review in /dev-story auto-run (owner asked for no-ask flow 2026-12-21)

## Calls beyond the design
- Factory in `src/app/id-source.ts`; deps `{ randomUUID?, getRandomValues }` (buffer typed `Uint8Array<ArrayBuffer>` for TS 7) · kept 2026-12-21
- randomUUID vs fallback decided once at factory time; fallback allocates a fresh 16-byte array per call · kept 2026-12-21
