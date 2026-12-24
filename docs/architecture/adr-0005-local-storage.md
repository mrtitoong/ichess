# ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard)

## Status
Accepted

## Date
2026-12-11

## Last Verified
2026-12-11 (MDN pages read on this date, see References Consulted); 2026-12-18 (spike `prototypes/storage-lock-spike/`: Validation Criteria 1-3 on real Chrome 159, Windows; other browsers not measured)

## Decision Makers
Project owner; Claude (drafting). Engine validation: `lead-programmer` (2026-12-11: 2 blocking items resolved with the owner — GDD exception for contexts without Web Locks, registry claim corrected; reload race fixed by a bounded lock wait; `newId` moved out of `storage`; minor notes folded in). **Amended 2026-12-18** (acceptance): Verification Required (1)-(3) and Validation Criteria 1-3 passed in `prototypes/storage-lock-spike/` (Chrome 159, headless and headful); Depends On updated (ADR-0001 and ADR-0002 Accepted); no reviewer agent run. TD-ADR skipped (lean mode). Merges required ADR #10 (identifiers) into this ADR at the owner's request (2026-12-11).

## Summary
`storage` (GDD #11) must keep learner progress and game history across reloads, write each record whole or not at all, detect a second open tab without getting stuck after a crash or reload, and ask for persistent storage. Decision: one IndexedDB database with a single object store of JSON-string records, one `put` per transaction, the tab that obtains a Web Lock within a short wait is the primary tab, `navigator.storage.persist()` is requested once, and `gameId` / `deviceId` come from an `IdSource` injected by `app` (`crypto.randomUUID()` with a `getRandomValues` fallback).

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web (Vite 8.3.4, TypeScript 7.0.2) |
| **Domain** | Persistence (browser storage) |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH — `docs/engine-reference/web/` covers none of IndexedDB, Web Locks, `navigator.storage` or `crypto.randomUUID`. Facts below are sourced from MDN (read 2026-12-11, marked **[S]**) or listed as NOT SOURCEABLE / NEEDS VERIFICATION. |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md`, `deprecated-apis.md`, `current-best-practices.md` (`file://` section) — no storage content. MDN: Web_Locks_API, LockManager/request, StorageManager/persist, StorageManager/estimate, Storage_quotas_and_eviction_criteria, IndexedDB_API/Using_IndexedDB, IDBTransaction/durability, Crypto/randomUUID. Note: the "Using IndexedDB" page was truncated; the `blocked` / `versionchange` item rests on a summary, not verbatim text. |
| **Post-Cutoff APIs Used** | None. All browser APIs used here reached MDN Baseline before May 2025 (`IDBTransaction.durability` May 2024, Web Locks March 2022, `persist()` December 2021, `randomUUID()` March 2022). The gap is coverage, not recency: the engine reference does not document them. |
| **Verification Required** | (1) Web Lock is released when the primary tab crashes or is killed (**NOT STATED on MDN**; GDD hard requirement). (2) Exactly one of two tabs opened at the same time gets the lock. (3) A reload of the primary tab reaches `ready` within `lock_wait_ms`. **(1)-(3) confirmed 2026-12-18 on Chrome 159 desktop** (`prototypes/storage-lock-spike/`: renderer crash and abrupt close release the lock, 20/20 simultaneous opens give one `ready`, 20/20 reloads `ready` in at most 20 ms); Firefox, Safari and tablets not measured. (4) Behaviour on `file://` and on plain `http://` LAN hosts (secure-context rules). (5) `index.getAll(ns)` on the `by-ns` index. (6) `complete` event versus durable write on Chromium, Firefox, Safari. (7) TypeScript 7 DOM typings for `durability`, `LockManager` and `Lock \| null` (compile a stub with `tsc`). (8) `crypto.getRandomValues` availability outside secure contexts (from memory, unverified). (9) Real record size and quota on the club tablets (sets `max_games`). |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (storage is a Foundation module with one fixed edge to `i18n`; `storage-status` event; DI, no I/O at construction) — Accepted 2026-12-18. ADR-0002 (static `dist/`, `base: './'`; deployment origin) — Accepted 2026-12-18. |
| **Enables** | mastery-check and mistake-log hydrate code; ai-opponent `gameId`; the `feedback-audio` `settings/audio` read; later Alpha ADR for account sync (reads the whole store). |
| **Blocks** | Epics for `storage`, `mastery`, `mistake-log`; first story that calls `storage.open()`; ai-opponent story that creates a game record (`gameId`). |
| **Ordering Note** | Acceptance also needs Verification Required items (1)–(3) proven by Playwright checks (Validation Criteria 1–3), and the `local-storage.md` amendment for contexts without Web Locks (rule 8, Edge Cases) written. **Both met 2026-12-18** (spike `prototypes/storage-lock-spike/`; GDD rule 8 and Edge Cases carry `tabGuard: 'off'`). |

## Context

### Problem Statement
The MVP proves its value by measuring 5 games before and 5 after a lesson across several weeks (`local-storage.md` Overview). Progress and the game log must survive reloads. The GDD hands five choices to an ADR: the browser mechanism, per-record atomicity, detection of another tab, the persistent-storage request, and quota handling. `architecture.md` also asks to re-fix `max_games` and to settle `gameId` / `deviceId` generation (Open Question 7).

### Constraints
- No network, no account in the MVP; data never leaves the device except the learner's own export.
- Must work from the shipped static `dist/` (ADR-0002). Whether it is served over HTTPS is **not decided**; several APIs below exist only in secure contexts.
- `storage` is Foundation: no import of Feature modules; replaceable by a fake in tests (ADR-0001).
- Vitest runs in Node, which has no IndexedDB; logic must be testable without it.
- Gameplay and tuning values are data, not code (`coding-standards.md`).

### Requirements
- `put` / `remove` write one record whole or not at all (`local-storage.md` rule 3).
- A crash of the primary tab must not leave later tabs stuck in `other-tab` (GDD Edge Cases, "hard requirement").
- Exactly one primary tab when two tabs open at nearly the same time.
- Corrupt records are reported, never deleted. A namespace with a newer schema becomes read-only.
- Failure reduces function and never blocks Home (Architecture Principle 5).

## Decision

### 1. Mechanism: IndexedDB, one object store
- Database name `ichess` (origin-scoped), database version `1`, one object store `records`, key path `id` = `` `${ns}/${key}` ``, one index `by-ns` on field `ns`. Namespaces are the fixed list in `architecture.md` (`mastery`, `mistakelog`, `meta`, `settings`) and contain no `/`.
- Stored value: `{ id, ns, json }` where `json` is `JSON.stringify({ v, writtenAt, data })`. Storing a string makes the GDD's "cannot be parsed" corruption case real, and is exactly the format Alpha sync will read (GDD rule 12). **Amended 2026-12-24** (story LS-001; replaces the false claim that non-JSON values are rejected): `JSON.stringify` silently changes most non-JSON values (a Map becomes `{}`, a Date a string), so passing plain JSON data is the caller's contract (GDD rule 2) and the store does not check it. `put` rejects with a `TypeError` and writes nothing when `data` has no JSON form at all (`undefined`, a function, a symbol, a BigInt, a cycle); this is a caller bug, not a `PutFailure`.
- `loadAll(ns)` reads the `by-ns` index, parses each `json`, drops unreadable ones into `corruptKeys`, and applies the schema rules (equal: return; older: run `upgrade` and write back; newer: namespace read-only).
- The database version is never raised in the MVP. Schema evolution lives in the envelope `v` of each namespace, not in IndexedDB versions. An `onversionchange` handler closes the connection so a future upgrade in another tab is not blocked **[S: summary only]**.

### 2. Whole-record writes
- Each `put` / `remove` is **one** `readwrite` transaction with **one** request, created with `durability: 'strict'`. The promise resolves on the transaction `complete` event and rejects on `error` / `abort`. An unhandled request error aborts and rolls back the whole transaction **[S]**, so the old record stays intact.
- `QuotaExceededError` from IndexedDB **[S]** maps to `failed('quota')`. The name is read from `transaction.error` on both the `error` and the `abort` events, because a quota failure may surface only as an abort (from memory, unverified; covered by Validation Criteria 5). Other errors map to `failed('io')`. Both move the store to `degraded` and add the key to the failed-keys set (GDD rule 4). `storage` never retries.
- `db.transaction()` can throw synchronously once the connection has been closed (for example after `onversionchange`). The call is wrapped: the result is `failed('io')` and the status becomes `unavailable` until reload.
- `durability: 'strict'` is a hint **[S]**; MDN does not state that `complete` implies the data is on disk, and notes Firefox may fire `complete` before the flush **[S]**. The MVP accepts a small loss window on power loss (see Risks).

### 3. Tab guard: Web Locks
- At `open()`, call `navigator.locks.request('ichess-primary-tab', { signal }, cb)` where `signal` aborts after `lock_wait_ms` (provisional 1500 ms, **NOT SOURCEABLE**, tuning value in `data/tuning/tuning.json` section `storage`, ADR-0008). If `cb` runs, this tab is primary and `cb` returns `new Promise<never>(() => {})`, holding the lock for the lifetime of the page **[S: lock released when the callback's task completes; locks scoped to origin]**. The request is deliberately not awaited (lint exception noted at the call). If the request rejects with `AbortError` **[S: rejects if the request is aborted]**, the status is `other-tab` and nothing is written.
- **Why a bounded wait, not `ifAvailable`:** on a reload of the primary tab the new page may ask for the lock before the old page has released it (from memory, unverified). `ifAvailable` would then report `other-tab` with no other tab open, and GDD rule 8 uses reload as the way out of `other-tab`. Waiting up to `lock_wait_ms` lets the old page's release arrive. Chosen with the owner on 2026-12-11. Cost: a second real tab waits `lock_wait_ms` before its blocked screen.
- Opening is an async race with `open_timeout_ms`; a timeout gives `unavailable` (GDD rule 7). `lock_wait_ms` must be smaller than `open_timeout_ms`.
- **If `navigator.locks` is missing or `request` throws `SecurityError` [S]** (typical for non-secure contexts), the store opens as `ready`, `meta` records `tabGuard: 'off'`, the export carries it, and two tabs may overwrite each other. Chosen with the owner on 2026-12-11 over `unavailable` (loses progress) and a heartbeat lease (unsourced, fragile in hidden tabs). **This is an exception to the GDD rule "exactly one primary tab, never two"**; `local-storage.md` rule 8 and Edge Cases are amended alongside this ADR (owner decision 2026-12-11).
- **NOT SOURCEABLE:** MDN does not say a held lock is released when the tab closes abruptly or crashes. This is the GDD's hard requirement, so it is an acceptance condition (Validation Criteria 1), not an assumption.
- A user-initiated "take over" button stays an Open Question of the GDD and is out of scope here.

### 4. Persistent storage
- After a successful open as primary tab, if `navigator.storage?.persist` exists and `meta` has no `persistAsked`, call it once on the main thread and store `{ persistAsked: true, persisted: boolean }` in `meta` (exported). `persist()` is not available in Workers **[S]**. A `false` result or a missing API changes nothing for the learner (GDD rule 9). It is not asked again (see Risks).
- Browser behaviour **[S]**: Firefox shows a permission popup; Safari and most Chromium browsers decide without a prompt. A first-launch popup in Firefox is accepted for the MVP and noted for the UX spec.
- `StorageManager.estimate()` is **not** used for logic: MDN says its values are imprecise **[S]**. Quota failure is detected only by `QuotaExceededError`.

### 5. Private browsing and eviction
- IndexedDB in private modes lasts only in memory until the session ends **[S]**, and best-effort data can be evicted whole-origin, least-recently-used first, when the device lacks space **[S]**. `storage` cannot reliably detect either (GDD Edge Cases already accept this).

### 6. Identifiers (merged ADR #10)
- Ids come from an `IdSource` (`newId(): string`) that `app` builds and injects into `ai-opponent` (`gameId`, unique across app launches, `ai-opponent.md`) and `mistake-log` (`deviceId`, made once on first use, `mistake-log.md` rule 9). It is **not** part of `storage`: id generation has nothing to do with persistence, and tests inject a fixed sequence. No new module and no new import edge, so ADR-0001 is unchanged.
- The production `IdSource` returns `crypto.randomUUID()` when present (secure context only **[S]**), otherwise a v4-shaped id built from `crypto.getRandomValues` (availability outside secure contexts from memory, unverified: Verification Required 8). Ids carry no meaning and no personal data and are not security tokens.
- The module that needs the id calls `newId()` once per game / device and stores it.

### 7. Testability
- `storage` is built from a small `StorageBackend` interface (`getAllByNs`, `put`, `delete`, `acquirePrimaryLock`, `requestPersist`). Production uses the IndexedDB / Web Locks implementation; Vitest uses an in-memory fake. Real browser behaviour is tested in Playwright only. No IndexedDB-in-Node library is added.
- The `by-ns` index is kept for clarity; a key range on the `ns/` prefix of the primary key would do the same.

### Architecture Diagram
```
mastery / mistake-log / audio ──put(ns,key,data)──► storage ──► StorageBackend
                                                       │            ├─ IndexedDB  `ichess` / `records`
                                                       │            └─ Web Locks  `ichess-primary-tab`
                                                       └──► events: storage-status
home ◄── status() ── storage          (other-tab ⇒ blocked screen; degraded/unavailable ⇒ light line)
```

### Key Interfaces
Consistent with `architecture.md` §storage; additions in **bold**.
```ts
type Namespace = 'mastery' | 'mistakelog' | 'meta' | 'settings';
type StorageStatus = 'opening' | 'ready' | 'degraded' | 'unavailable' | 'other-tab';
type PutFailure = 'not-ready' | 'other-tab' | 'read-only' | 'unknown-namespace' | 'quota' | 'io';
// Amended 2026-12-24: AC 1 needs `v` and `writtenAt` beside `data`. loadAll rejects with Error('unknown-namespace') for a namespace outside the list.
interface StoredEnvelope { v: number; writtenAt: number; data: unknown }
interface Storage {
  open(): Promise<StorageStatus>;
  loadAll(ns: Namespace): Promise<{ records: Map<string, StoredEnvelope>; corruptKeys: string[]; state: 'ok' | 'newer-version' }>;
  put(ns: Namespace, key: string, data: unknown): Promise<{ ok: true } | { ok: false; reason: PutFailure }>;
  remove(ns: Namespace, key: string): Promise<{ ok: true } | { ok: false; reason: PutFailure }>;
  status(): StorageStatus;
  registerSchema(ns: Namespace, version: number, upgrade: (from: number, data: unknown) => unknown): void;
  tabGuard(): 'on' | 'off';              // **new**: also written to meta and the export
}
// **new**: built by `app`, injected into ai-opponent and mistake-log
interface IdSource { newId(): string; }
```
`architecture.md` §storage is updated to match (`PutFailure`, `tabGuard`, `IdSource`) when this ADR is written.

### Implementation Guidelines
- `storage` must be the only module that touches `indexedDB`, `navigator.locks` or `navigator.storage`; no other module may use them. This is a new forbidden pattern, registered in `docs/registry/architecture.yaml` with this ADR (not yet in the registry).
- `put` / `remove` must use exactly one transaction and one request each; must never batch several records into one transaction.
- `storage` must never delete a corrupt record and must never retry a failed write.
- `storage` must never inspect `data`; schema steps must be idempotent (GDD Edge Cases).
- The two timeouts (`open_timeout_ms`, `lock_wait_ms`) are tuning values: they live in `data/tuning/tuning.json`, section `storage`, and arrive as `deps.tuning` (ADR-0008, which also checks `lock_wait_ms` < `open_timeout_ms` at build). Identity constants (lock name, database name, store name, `durability`) are named constants in `src/foundation/storage/constants.ts`, never inline and never tuning. **Amended 2026-12-11:** replaces "live in one config file".
- `open()` must never reject: every failure becomes a `StorageStatus` (`unavailable`) so Home always mounts.
- Every API absent in the current context must be feature-tested (`typeof navigator.locks`, `navigator.storage?.persist`, `crypto.randomUUID`), never assumed.

## Alternatives Considered

### Alternative 1: localStorage + heartbeat
- **Description**: One string key per record; tab detection by a timestamp refreshed on an interval.
- **Pros**: Synchronous and trivial; no async open.
- **Cons**: Quota and size limits not sourced here; an interval heartbeat is throttled in hidden tabs and a crash leaves a stale stamp until it expires, which conflicts with the hard "never stuck" requirement. Synchronous writes block the main thread.
- **Rejection Reason**: Weakest on the GDD's hard requirement and on capacity for up to `max_games` records.

### Alternative 2: IndexedDB through a library (idb, Dexie)
- **Description**: Same store, wrapped by a third-party package.
- **Pros**: Promise API, fewer lines.
- **Cons**: New dependency to pin, audit and keep compatible with Vite 8 / TS 7; the wrapper needed here is about a hundred lines (one store, one request per transaction).
- **Rejection Reason**: Cost without need. Revisit if the wrapper grows.

### Alternative 3: IndexedDB with structured-clone values (no JSON string)
- **Description**: Store `{v, writtenAt, data}` directly.
- **Pros**: No stringify / parse step.
- **Cons**: Accepts values that are not JSON-safe, so Alpha sync could not assume a format; "cannot be parsed" corruption would not exist as a distinct case.
- **Rejection Reason**: The JSON string is the contract the GDD (rule 12) promises to Alpha.

## Consequences

### Positive
- Meets every hard GDD rule on paper with one small module and no new dependency.
- Failure modes are explicit statuses; Home always loads.
- Logic is testable in Node through the fake backend.

### Negative
- Several guarantees depend on browser behaviour that MDN does not state (lock release on crash, durability on `complete`).
- Over plain `http://` hosts, tab protection, persistent storage, `estimate()` and `crypto.randomUUID()` are unavailable; the app runs with weaker guarantees (`tabGuard: 'off'`).
- JSON string storage costs a parse per record at load.

## Risks
- **Lock not released on crash** — would trap learners in `other-tab`. Mitigation: acceptance condition; if the check fails, replace the guard (new ADR) before any storage code ships.
- **Reload slower than `lock_wait_ms`** — a reload would show the blocked screen. Mitigation: reload test (Validation Criteria 3); the value is tuning data (`tuning.json` section `storage`), raise it if the test fails on the club tablets.
- **`persist()` asked only once** — Chromium may deny at first and grant later (from memory, unverified); the MVP does not ask again, to avoid a Firefox popup at every launch. Revisit if exported `meta` shows `persisted: false` on club devices.
- **Lock held for the page lifetime** may keep the page out of the back/forward cache (from memory, unverified). Harmless for this app.
- **Non-secure deployment** — tab guard and persistence silently off. Mitigation: `tabGuard()` is visible in `meta` and export; deployment over HTTPS is an item for ADR-0002's owner decision.
- **`complete` before the disk flush** — last write lost on power loss. Mitigation: `strict` durability; callers rewrite whole state on next change (GDD rule 4).
- **Quota or eviction wipes everything** — the origin is evicted whole **[S]**. Mitigation: `persist()` request, export reminder (GDD Open Question), `max_games` stays 200 until measured.
- **Firefox permission popup on first launch** — confusing for children. Mitigation: raise in UX spec; `persist()` could move to the first export if rejected.
- **`max_games` and record size unmeasured** — no quota number is sourced.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| local-storage.md | Rules 2–3: envelope `{v, writtenAt, data}`, `loadAll/put/remove/status`, whole-record write | JSON-string envelope; one request per transaction; rollback on error **[S]** |
| local-storage.md | Rules 4, 5: no retry, degraded on failure, corrupt keys kept | Failed-keys set, `failed('quota'|'io')`, parse failures listed and never deleted |
| local-storage.md | Rule 6: schema versions, newer ⇒ read-only | Envelope `v` per namespace; DB version fixed at 1 |
| local-storage.md | Rule 7: open once, `open_timeout_ms` | `open()` never rejects; timeout ⇒ `unavailable` |
| local-storage.md | Rule 8 and Edge Cases: one primary tab, crash must not stick, two tabs at once | Web Locks with a bounded wait; crash, simultaneous open and reload are acceptance tests. Exception without Web Locks: `tabGuard: 'off'` (GDD amended) |
| local-storage.md | Rule 9: persistent storage request | `persist()` once, result in `meta` |
| local-storage.md | Rule 12: Alpha-ready format | Envelope is a JSON string with ns, key, `v`, `writtenAt` |
| mistake-log.md | `max_games`, `deviceId` (rule 9) | `max_games` kept at 200 pending measurement; `IdSource.newId()` |
| ai-opponent.md | `gameId` unique across launches, made at game creation | `IdSource.newId()` |
| feedback-audio.md | `settings/audio` flag | Namespace `settings` |
| home-navigation.md | Light warning line, `other-tab` blocked screen | `status()` and `storage-status` event |

## Performance Implications
- **CPU**: One parse per record at load; one stringify per write. Negligible at 200 games.
- **Memory**: All records of a namespace held in memory by their owners after `loadAll`.
- **Load Time**: `open()` bounded by `open_timeout_ms` (5000 ms, provisional, **NOT SOURCEABLE**); Home waits for it. Not yet measured on club tablets.
- **Network**: None.

## Migration Plan
No existing storage code. `app` constructs `storage` in the order of `architecture.md` §Data Flow 5. The `ichess` database is created at version 1 on first open.

## Validation Criteria
1. **Playwright, real Chrome:** open tab A, take the lock; kill tab A abruptly (page crash / close without unload handlers); open tab B; B must reach `ready`, never `other-tab`. **Required before Accepted.** PASSED 2026-12-18 (Chrome 159; `chrome://crash`, CDP `Page.crash`, abrupt close).
2. Open two pages in the same instant, repeated at least 20 times; exactly one is `ready`, the other `other-tab`. **Required before Accepted.** PASSED 2026-12-18 (20/20, Chrome 159).
3. Reload the primary tab 20 times in a row: every reload reaches `ready`, never `other-tab`. **Required before Accepted.** PASSED 2026-12-18 (20/20, at most 20 ms, Chrome 159). The first `storage` story turns checks 1-3 into `*.served.spec.ts` specs (ADR-0002).
4. Serve over plain `http://` on a non-localhost host (or with `navigator.locks` deleted): status `ready`, `tabGuard() === 'off'`, export shows it.
5. Fill the store until a `put` fails: result `failed('quota')`, status `degraded`, old record intact, next successful write returns to `ready`.
6. Write a record that is not valid JSON by hand: it appears in `corruptKeys` and is still on disk after `loadAll`.
7. Vitest with the fake backend covers rules 3–6 and 10 of `local-storage.md` without a browser.
8. A typed stub of the backend compiles with the project's `tsc` (TypeScript 7) without `any` casts.
9. Measure one real game record and the quota on the club tablets, then re-fix `max_games` (Open Question).

## Related
- `design/gdd/local-storage.md` (primary), `mastery-check.md`, `mistake-log.md`, `feedback-audio.md`, `home-navigation.md`, `ai-opponent.md`.
- `docs/architecture/architecture.md` §storage, Open Questions 4 and 7 (both closed by this ADR once Accepted), Required ADRs 5 and 10.
- ADR-0001 (layers, `storage-status`), ADR-0002 (deployment origin, `file://`).
- **GDD sync done 2026-12-18:** `mistake-log.md` rule 9 and AC 27 now list `tabGuard`; the persistence result reaches the export as the `warnings` code `not-persisted` (ADR-0012).
