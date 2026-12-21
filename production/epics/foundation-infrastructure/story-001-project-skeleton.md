# Story 001: Project skeleton and composition root

> **Epic**: Foundation Infrastructure
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-21

## Context

The repo still holds the web template's sample game (Canvas 2D, `src/main.ts`, `src/hook.ts`, `src/game/rules.ts`, `data/config.json`). This story replaces it with the layered folder layout of ADR-0001, a single entry module in `src/app/`, the Vite config of ADR-0002 and the second type-check config for tests and tools. Every later story builds on these folders.

**GDD**: none (infrastructure epic; source `docs/architecture/architecture.md`)
**Requirement**: `TR-build-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0001: Layers, event bus and composition root; ADR-0002: Build, packaging and release
**ADR Decision Summary**: Code lives in `src/<layer>/<module>/` with a public `index.ts`; `src/app/main.ts` is the only entry and the only place that builds modules. `dist/` is the shipped static folder (`base: './'`); `build:single` is an engine-less boot smoke whose output holds only `index.html`.
**ADR Version**: ADR-0001 2026-12-17; ADR-0002 2026-12-10

**Engine**: Web (Vite 8.3.4, TypeScript 7.0.2) | **Risk**: HIGH
**Engine Notes**: TS 7 defaults `types` to `[]`, so `"types": ["vite/client"]` must stay in `tsconfig.json`. TS 7 ships no JS compiler API. Vite 8 uses Rolldown: never `build.rollupOptions`.

**Control Manifest Rules (this layer)**:
- Required: expose each module's API from `src/<layer>/<module>/index.ts`; create every module instance only in `src/app/main.ts`; no I/O at construction
- Required: `base: './'` and `publicDir: mode === 'single' ? false : 'public'`; keep `"types": ["vite/client"]`
- Required: `tsconfig.node.json` (`include: ["tests","tools","src"]`, `types: ["vite/client","node"]`) checked right after `tsc --noEmit` in both builds; `@types/node` pinned at 24.19.4
- Forbidden: module-level mutable state, a global bus, a module instance outside `src/app/`; `build.rollupOptions` / `worker.rollupOptions`

---

## Acceptance Criteria

*From ADR-0001 §1, §3, §5 and ADR-0002 Decision 1, 4, 5, scoped to this story:*

- [ ] The template sample game is gone (`src/main.ts`, `src/hook.ts`, `src/game/`, `data/config.json`, `tests/unit/rules.test.ts`); `index.html` loads `src/app/main.ts`, which is the only entry module
- [ ] Folders `src/foundation/{rules,engine,storage,i18n,events,shared-types}`, `src/core/{board,curriculum}`, `src/feature/{mistake-detection,consequence-replay,lesson-runner,mastery,ai-opponent,post-game,mistake-log}`, `src/presentation/{home,audio}` each exist with an `index.ts`
- [ ] `vite.config.ts` has `base: './'` and `publicDir: mode === 'single' ? false : 'public'`, with its header and `publicDir` comments rewritten to match ADR-0002; after `npm run build:single`, `dist-single/` contains only `index.html`
- [ ] `@types/node` 24.19.4 (exact) is a devDependency; `tsc --noEmit -p tsconfig.node.json` passes and runs right after `tsc --noEmit` in both `build` and `build:single`

---

## Implementation Notes

*Derived from ADR-0001 and ADR-0002 Implementation Guidelines:*

- `index.ts` files of modules not built yet export nothing; they exist so the layer guard (story 002) has a skeleton to pass on.
- `src/app/main.ts` waits for `DOMContentLoaded` and renders nothing yet beyond what the boot spec (story 004) needs to see the page load without errors.
- **Build chain is added step by step (owner decision 2026-12-21).** This story writes `build` and `build:single` with only the steps whose tools exist: `tsc --noEmit && tsc --noEmit -p tsconfig.node.json && vite build [--mode single]`. Story 006 inserts the tuning gate. The `gen`, content check, `check-dist` and engine copy steps are inserted by the curriculum, i18n and stockfish-integration epics at the positions ADR-0006 §6 (as amended by ADR-0007 and ADR-0008) gives. Each inserting story keeps the order of that line.
- `vite.config.ts` keeps its `test.include` until story 006 replaces it with `test.projects`.
- No `public/` content yet (engine files come with the stockfish-integration epic).

---

## Out of Scope

- Story 002: the layer import test
- Story 003: the event bus and `EventMap`
- Story 004: Playwright projects, `boot.single.spec.ts` rename, smoke config
- Story 006: `tuning.json`, the Vitest `projects` layout and the tuning gate

---

## Files

- `index.html` — modified (loads src/app/main.ts, #app root)
- `vite.config.ts` — modified (publicDir by mode, comments)
- `tsconfig.node.json` — created
- `package.json`, `package-lock.json` — modified (build chains, @types/node 24.19.4)
- `src/app/main.ts` — created
- `src/{foundation,core,feature,presentation}/*/index.ts` — 17 created
- `tests/unit/build/single-output.test.ts` — created
- `tests/integration/boot.spec.ts` — rewritten as minimal @boot stand-in (deviation; story 004 renames)
- Deleted: `src/main.ts`, `src/hook.ts`, `src/game/`, `data/config.json`, `tests/unit/rules.test.ts`

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-001 Project skeleton** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/unit/build/single-output.test.ts` (asserts `dist-single/` holds only `index.html` after `build:single`), plus `npm run build` and `npm run build:single` passing

**Status**: [x] Created — tests/unit/build/single-output.test.ts (28 tests)

---

## Dependencies

- Depends on: None
- Unlocks: `production/epics/foundation-infrastructure/story-002-layer-import-guard.md`, `production/epics/foundation-infrastructure/story-003-event-bus.md`, `production/epics/foundation-infrastructure/story-004-playwright-projects.md`, `production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md`

## Completion Notes
**Completed**: 2026-12-21
**Criteria**: 4/4 passing (none deferred)
**Deviations**: `tests/integration/boot.spec.ts` rewritten as a minimal `@boot` test (story 004 owns the rename and Playwright projects); `tsconfig.node.json` also includes `vite.config.ts` and `playwright.config.ts` (beyond the manifest's include list; refresh the manifest at the next `/create-control-manifest`); `docs/engine-reference/web/breaking-changes.md:117` corrected (Vitest option order)
**Test Evidence**: `tests/unit/build/single-output.test.ts` (28 tests); retained screenshot `production/qa/evidence/story-001-project-skeleton/01-booted-app.png`
**Reviewed by**: /code-review (you said you ran it; not verified here)

## Calls beyond the design
- `<div id="app">` root with `data-booted="true"` set by `src/app/main.ts` (`index.html`, `src/app/main.ts`) · kept 2026-12-21
- `tsconfig.node.json` includes `vite.config.ts` and `playwright.config.ts` (`tsconfig.node.json`) · kept 2026-12-21
- Minimal `@boot` stand-in in `tests/integration/boot.spec.ts` and package name `ichess` (`tests/integration/boot.spec.ts`, `package.json`) · kept 2026-12-21
