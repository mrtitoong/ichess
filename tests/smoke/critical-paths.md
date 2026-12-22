# Smoke Test: Critical Paths — iChess

**Purpose**: Build-health gate before QA hand-off; run in under 15 minutes.
**Run via**: `/smoke-check` (reads this file). Automated half: `npm test` (also in CI, `.github/workflows/tests.yml`).
**Update**: add an entry when a story makes something player-visible or adds a core system.
**Last updated**: 2026-12-22 (after Sprint 1: foundation + first chess-rules slice)

## Build (always run)

1. `npm run build` and `npm run build:single` exit 0 (both run the tuning gate and `tsc` on app + node configs first)
2. Tuning gate rejects a bad value: set one `data/tuning/tuning.json` value out of range → `npm run test:tuning` exits 1; restore → exit 0, `git diff` empty

## Boot (always run)

3. `npm run smoke` (`@boot`): `dist-single/index.html` opened from disk loads with no page or console error, `#app[data-booted="true"]`
4. `dist/` served by `vite preview` and under the `/ichess/` sub-path both boot the same way (Playwright `served` + `served-subpath` projects, in `npm run test:e2e`)

## Core logic (always run)

5. `npm run test:unit` passes — layer guard, event bus, rules (create game, FEN checks, apply moves), IdSource, tuning validator

## Not yet applicable (enable when the story lands)

6. Save / load round-trip — local-storage epic (store basics, LS-001)
7. Board renders and accepts a move by mouse and touch — board stories; needs a human-observed screenshot in `production/qa/evidence/` (QA sign-off 2026-12-21, condition 3)
8. Stockfish engine loads in the Worker and answers `analyse` — stockfish-integration epic
9. Performance on the club tablet — once a performance block exists in `project.yaml`
