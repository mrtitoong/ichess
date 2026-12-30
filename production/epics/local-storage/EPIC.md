# Epic: Local Storage

> **Layer**: Foundation
> **GDD**: design/gdd/local-storage.md
> **Architecture Module**: `storage` (#11)
> **Status**: Ready
> **Stories**: 8 stories — see the Stories table below

## Overview

Keeps the app's data in the learner's browser so progress and game history survive reloads. It offers one shared store split by namespace (MVP: `mastery`, `mistakelog`, `settings`); each caller owns its record shapes, while this module owns the envelope (schema version, write time), whole-record writes, detection of an unusable store or corrupt data, write-failure handling, quota handling and primary-tab detection, in a format the later Accounts & Sync tier can migrate. It exposes `loadAll`, `put`, `remove`, `status` and a status event. Data never leaves the device unless the learner exports it (mistake log). It decides nothing about what to store and has no screen.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0005: Local storage and identifiers (IndexedDB, Web Locks tab guard) | IndexedDB, whole-record writes, Web Locks other-tab guard, quota handling | HIGH |
| ADR-0008: Tuning data and build-time constant checks | `storage` section: `open_timeout_ms`, `lock_wait_ms`; constraint `lock-lt-open` | LOW |
| ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types | `storage.*` keys for status and warning text | MEDIUM |
| ADR-0001: Layers, event bus and composition root | `storage → i18n` is the only same-layer edge for this module | MEDIUM |

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-local-storage-001 | Browser storage, whole-record writes, other-tab detection, quota handling | ADR-0005 ✅ |

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | Backend interface, namespaces and basic operations | Logic | Complete | ADR-0005, ADR-0001 |
| 002 | Write failures and degraded status | Logic | Complete | ADR-0005 |
| 003 | open(), timeout, persistence request and status event | Logic | Complete | ADR-0005, ADR-0008, ADR-0001 |
| 004 | Corrupt records and schema versions | Logic | Complete | ADR-0005 |
| 005 | Schema edge cases, raw format and typed backend | Logic | Ready | ADR-0005 |
| 006 | IndexedDB backend and Web Locks tab guard | Integration | Ready | ADR-0005, ADR-0002 |
| 007 | Browser edge cases: tab guard off, quota, corrupt record | Integration | Ready | ADR-0005 |
| 008 | IdSource | Logic | Complete | ADR-0005 |

GDD ACs outside this epic (storage has no screen of its own): AC 20, 21, 22, 24 → home-navigation epic (UI and whole-app checks); AC 25 → mastery-check epic; AC 26, 27 → mistake-log epic. ADR-0005 Validation 9 (tablet record size, `max_games`) → mistake-log epic / owner open question.

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/local-storage.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
