# Epic: Local Storage

> **Layer**: Foundation
> **GDD**: design/gdd/local-storage.md
> **Architecture Module**: `storage` (#11)
> **Status**: Ready
> **Stories**: Not yet created — run `/create-stories local-storage`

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

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/local-storage.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
