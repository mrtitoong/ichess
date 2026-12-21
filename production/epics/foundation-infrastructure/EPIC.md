# Epic: Foundation Infrastructure

> **Layer**: Foundation
> **GDD**: none — source is `docs/architecture/architecture.md` (Module Ownership → Foundation) and `CLAUDE.md` (build commands); added by owner decision 2026-12-21
> **Architecture Module**: `events`, `shared-types`, `app` (composition root, outside the layers), build and test scaffold
> **Status**: Ready
> **Stories**: 6 stories — see the Stories table below

## Overview

The skeleton every other epic stands on. It sets up the Vite 8 / TypeScript 7 project with the `build`, `build:single` and `test:e2e` scripts and the three Playwright projects (served, served-subpath, boot), the Vitest `projects` layout with the `tuning` gate, the typed synchronous event bus (`emit`, `on`), the `shared-types` module (`EventMap` with kebab-case keys, FEN/UCI types, result shapes, annotation roles; types only, imports nothing), the layer import guard (ADR-0001 §2 edge list), and the `app` composition root with its single start-up function. No module may emit an event or be constructed before this epic's bus, types and composition root exist.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0001: Layers, event bus and composition root | Fixed layers and same-layer edge list; one typed synchronous bus built in `app` and injected; `createX(deps)` only in `app` | MEDIUM |
| ADR-0002: Build, packaging and release | `build` / `build:single`, Stockfish files kept out of the single-file build; `test:e2e` and smoke via Playwright projects | HIGH |
| ADR-0006: Curriculum data format, loading and build-time checks | Only the Vitest `projects` pattern and `gen` script that this scaffold sets up; curriculum itself is a Core epic | MEDIUM |
| ADR-0008: Tuning data and build-time constant checks | One `data/tuning/tuning.json`, typed section per module handed out by `app`, Vitest `tuning` project fails the build on bad values | LOW |

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-build-001 | `build:single` (single-file) conflicts with Stockfish worker/wasm in `public/` | ADR-0002 ✅ |

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | Project skeleton and composition root | Integration | Complete | ADR-0001, ADR-0002 |
| 002 | Layer import guard | Logic | Complete | ADR-0001 |
| 003 | Event bus and EventMap | Logic | Complete | ADR-0001 |
| 004 | Playwright projects and boot smoke | Integration | Complete | ADR-0002 |
| 005 | Tuning validator | Logic | Complete | ADR-0008 |
| 006 | Tuning data, delivery and build gate | Integration | Complete | ADR-0008, ADR-0006 |

Build chain note (owner decision 2026-12-21): `build` and `build:single` grow step by step; the `gen`, content check, `check-dist` and engine copy steps are inserted by the curriculum, i18n and stockfish-integration epics at the positions of ADR-0006 §6.

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every Validation Criteria item of ADR-0001, ADR-0002 and ADR-0008 (and the `projects` items of ADR-0006) verified in the real project, not only in the spikes
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
