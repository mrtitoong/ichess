# Story 004: Playwright projects and boot smoke

> **Epic**: Foundation Infrastructure
> **Status**: Complete
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: 2026-12-21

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

- `playwright.config.ts` — modified (3 projects, 2 webServers; exports SERVED_PORT, SUBPATH_PORT, SUBPATH_PREFIX)
- `playwright.smoke.config.ts` — created
- `tools/serve-subpath.mjs` — created (node:http only)
- `package.json` — modified (`test:e2e`, `smoke`)
- `tsconfig.node.json` — modified (includes `playwright.smoke.config.ts`)
- `index.html` — modified (`<link rel="icon" href="data:,">`)
- `tests/integration/boot.single.spec.ts` — renamed from `boot.spec.ts`
- `tests/integration/app.served.spec.ts` — created
- `tests/integration/app.subpath.spec.ts` — created
- `tests/unit/build/spec-urls.test.ts` — created (6 tests, no port/prefix in specs)

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-004 Playwright projects** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/integration/boot.single.spec.ts`, `app.served.spec.ts`, `app.subpath.spec.ts` passing under `npm run test:e2e`; `npm run smoke` passing with no `dist/`

**Status**: [x] Created — 3 specs + tests/unit/build/spec-urls.test.ts

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: None within this epic (served specs of stockfish-integration and local-storage)

## Completion Notes
**Completed**: 2026-12-21
**Criteria**: 4/4 passing (none deferred)
**Deviations**: `index.html` gained `<link rel="icon" href="data:,">` (Chrome's own `/favicon.ico` request 404'd in the served specs; fixed at the source instead of filtering console errors); `tsconfig.node.json` include += `playwright.smoke.config.ts`
**Test Evidence**: `rm -r dist; npm run smoke` → 1 passed, no `dist/` created, no server; `rm -r dist; npm run test:e2e` → builds both, starts both servers, 3 passed (boot, served, served-subpath); `tests/unit/build/spec-urls.test.ts` 6 tests
**Reviewed by**: self review in /dev-story auto-run (owner asked for no-ask flow 2026-12-21)

## Calls beyond the design
- Ports 4801 (served) and 4802 (sub-path), prefix `/ichess/`, as in the spike (`playwright.config.ts`) · kept 2026-12-21
- Browser pinned as `browserName: 'chromium'` + the template `checkBrowser()` executable (installed Chrome here) (`playwright.config.ts`) · kept 2026-12-21
- `boot` project `baseURL` = `file://` URL of `dist-single/`; spec does `goto('./index.html')` (`playwright.config.ts`) · kept 2026-12-21
- Sub-path server: positional args `<port> <prefix> <root>`; prefix without `/` → 301; GET/HEAD only; `cache-control: no-store`; traversal → 404; MIME list html/js/mjs/css/json/svg/png/ico/wasm (`tools/serve-subpath.mjs`) · kept 2026-12-21
- Empty `data:` favicon in `index.html` · kept 2026-12-21
