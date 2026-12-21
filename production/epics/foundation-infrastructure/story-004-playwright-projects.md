# Story 004: Playwright projects and boot smoke

> **Epic**: Foundation Infrastructure
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Engine, IndexedDB and Web Locks checks need a served build; the single-file build is kept only as an engine-less boot smoke. This story replaces the template's single-project Playwright setup with the three projects of ADR-0002 Decision 6 and the separate smoke config, proven by the spike `prototypes/playwright-config-spike/`.

**GDD**: none (infrastructure epic; source `docs/architecture/architecture.md`)
**Requirement**: none in the TR registry (infrastructure epic with no GDD); traced to ADR-0002 Decision 6 and its 2026-12-17/18 Validation Criteria
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0002: Build, packaging and release
**ADR Decision Summary**: Playwright has three projects chosen by spec filename (`served`, `served-subpath`, `boot`); ports and prefix only in `playwright.config.ts`; the boot smoke runs through `playwright.smoke.config.ts` with no web server.
**ADR Version**: 2026-12-10 (amended 2026-12-17, 2026-12-18)

**Engine**: Web (Vite 8.3.4, Playwright 1.64.1) | **Risk**: HIGH
**Engine Notes**: Playwright 1.64.1 starts every `webServer` for any `--project` selection (spike E3), hence the separate smoke config. With a `webServer` array each project sets `use.baseURL` itself. Specs navigate with `./` (a leading `/` leaves the sub-path prefix, spike E2).

**Control Manifest Rules (this layer)**:
- Required: three projects by filename `*.served.spec.ts` / `*.subpath.spec.ts` / `*.single.spec.ts`; ports and prefix only in `playwright.config.ts`; `reuseExistingServer: !process.env.CI` on both `webServer` entries
- Required: boot smoke via `playwright.smoke.config.ts` (main config, `webServer: undefined`, only `boot`)
- Forbidden: hard-coding a port or the prefix in a spec; opening `dist/` with `file://`; naming an engine/storage/Locks spec `*.single.spec.ts`

---

## Acceptance Criteria

*From ADR-0002 Decision 6 and Validation Criteria, scoped to this story:*

- [ ] `tests/integration/boot.spec.ts` is renamed `boot.single.spec.ts` and rewritten for the new app (page from `dist-single/` loads with no page error or console error; tagged `@boot`)
- [ ] On a checkout with no `dist/`, `npm run smoke` passes and starts no web server
- [ ] With no server running and `dist/` deleted, `npm run test:e2e` builds `dist/` and `dist-single/`, starts both servers and runs all three projects (`app.served.spec.ts`, `app.subpath.spec.ts`, `boot.single.spec.ts` each load the app with no errors)
- [ ] No spec contains a port or the sub-path prefix; specs navigate relative to `baseURL` with `./`

---

## Implementation Notes

*Derived from ADR-0002 Decision 6 and Implementation Guidelines:*

- Scripts: `"test:e2e": "npm run build && npm run build:single && playwright test"`, `"smoke": "npm run build:single && playwright test -c playwright.smoke.config.ts --grep @boot"`.
- `webServer` 1: `vite preview --port <P1> --strictPort`; `webServer` 2: `node tools/serve-subpath.mjs` (`node:http`, no new dependency) on `<P2>` with a prefix such as `/ichess/`.
- `tools/serve-subpath.mjs` is new code; the spike's `static-server.mjs` is throwaway and must not be imported (never import from `prototypes/`).
- Pin the Playwright browser in `playwright.config.ts` and note it; the template's `checkBrowser()` lookup may stay if it pins the same browser.
- The engine checks (engine `ready` and one `go depth` served and sub-path; delete-`.wasm` break check) belong to the stockfish-integration epic.

---

## Out of Scope

- Story 001: `build` / `build:single` scripts
- Stockfish-integration epic: every engine e2e check
- Local-storage epic: ADR-0005 Validation 1-3 (served specs)

---

## Files

- `playwright.config.ts`
- `playwright.smoke.config.ts`
- `tools/serve-subpath.mjs`
- `package.json`
- `tests/integration/boot.single.spec.ts` (renamed from `boot.spec.ts`)
- `tests/integration/app.served.spec.ts`
- `tests/integration/app.subpath.spec.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-004 Playwright projects** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/integration/boot.single.spec.ts`, `app.served.spec.ts`, `app.subpath.spec.ts` passing under `npm run test:e2e`; `npm run smoke` passing with no `dist/`

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: None within this epic (served specs of stockfish-integration and local-storage)
