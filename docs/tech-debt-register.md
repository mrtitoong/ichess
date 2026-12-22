## Technical Debt Register
Last updated: 2026-12-22
Total items: 6 (5 open, 1 resolved) | Open effort: 5S

| ID | Category | Description | Files | Effort | Impact | Priority | Status | Added | Sprint |
|----|----------|-------------|-------|--------|--------|----------|--------|-------|--------|
| TD-001 | Documentation | Control manifest's `tsconfig.node.json` include list (`tests`, `tools`, `src`) lags the code, which also includes `vite.config.ts`, `playwright.config.ts`, `playwright.smoke.config.ts` — from production/epics/foundation-infrastructure/story-001-project-skeleton.md | docs/architecture/control-manifest.md, tsconfig.node.json | S | Low | — | Open | 2026-12-21 | Backlog |
| TD-002 | Architecture | Layer guard does not scan `require()` / `createRequire`, so a `require('stockfish')` outside `foundation/engine` would pass (ADR-0001 §3 extraction list omits them) — from production/epics/foundation-infrastructure/story-002-layer-import-guard.md | tests/unit/architecture/layers.test.ts, docs/architecture/adr-0001-layers-event-bus.md | S | Med | — | Open | 2026-12-21 | Backlog |
| TD-003 | Test | `crypto.getRandomValues` over plain `http://` unverified (ADR-0005 Verification Required 8) — from production/epics/local-storage/story-008-id-source.md | src/app/id-source.ts | S | Med | — | Open | 2026-12-21 | Backlog |
| TD-004 | Performance | `tuning.json` is tree-shaken out of the bundle until a module reads its section; the "+2 KB" guardrail is unmeasured until then — from production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md | src/app/main.ts, data/tuning/tuning.json | S | Low | — | Open | 2026-12-21 | Backlog |
| TD-005 | Test | Vitest 5 uses its `minimal` reporter under an AI agent, hiding the tuning gate's unsourced-keys line; consider `--reporter=default` in `test:tuning` — from production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md | package.json | S | Low | — | Open | 2026-12-21 | Backlog |
| TD-006 | Test | No CI workflow: the test gate runs only locally, so "no merge if tests fail" is not enforced (`/test-setup` writes one) — from production/qa/qa-signoff-sprint-001-2026-12-21.md | .github/workflows/ | M | Med | — | Resolved 2026-12-22 (`/test-setup` → `.github/workflows/tests.yml`, commit 39e7ca7; first CI run green) | 2026-12-21 | Backlog |
