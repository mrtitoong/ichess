## Gate Check: Technical Setup → Pre-Production

**Date**: 2026-12-22
**Checked by**: gate-check skill (workflow: standard, review_mode: lean, qa.level: standard)
**Context**: third of the sequential catch-up gates (previous two CONCERNS, accepted).

### Required Artifacts (standard tier): 8/9 present
- [x] Engine chosen — Web (Vite 8.3.4, TS 7.0.2)
- [x] `project.yaml` engine and naming set
- [x] Foundation-layer ADRs — 12 ADRs, all Accepted
- [x] `docs/engine-reference/web/` exists
- [x] Test roots `tests/unit/` and `tests/integration/` exist with real tests
- [x] `docs/architecture/architecture.md`
- [x] `/architecture-review` full mode run (`architecture-review-2026-12-17d.md`, CONCERNS)
- [ ] **CI test workflow `.github/workflows/tests.yml` — MISSING** (no `.github/workflows/` directory)
- Art bible — not required at standard: no visual-asset stories exist

### Recommended (standard tier)
- [x] `docs/architecture/requirements-traceability.md`
- [ ] `design/accessibility-requirements.md` — absent; no accessibility tier committed
- [ ] `design/ux/interaction-patterns.md` — absent
- [ ] At least one screen UX spec started — absent

### Quality Checks
- [x] All 12 ADRs have Engine Compatibility, GDD Requirements Addressed and Knowledge Risk sections
- [x] Traceability: 0 Foundation gaps (review 17d); no deprecated API references
- [~] Performance budgets: `project.yaml` has no `performance` block; legacy `technical-preferences.md` has 60 fps / 16.6 ms, Draw Calls and Memory Ceiling `[TO BE CONFIGURED]`
- [~] ADR dependency graph: `adr-dep-graph.sh` printed `CYCLE: adr-0006 -> adr-0008`. Read both Depends On rows: false positive — ADR-0006's row names ADR-0008 only in prose ("…under ADR-0008, which depends on this ADR, so the edge stays on ADR-0003"). Real edges are acyclic. Reword ADR-0006's row to clear the script.

### Director Panel
Not run: the verdict is FAIL on an artifact blocker that no director verdict can lift. The panel runs on the re-check.

### Blockers
1. **No CI test workflow** — run `/test-setup` to create `.github/workflows/tests.yml` (also TD-006, retro action 2).

### Recommendations
- `/ux-design accessibility` to commit an accessibility tier; initialise `design/ux/interaction-patterns.md`.
- Add a `performance` block to `project.yaml` (draw-call and memory budgets).
- Reword ADR-0006 Depends On so the graph script stops reporting a cycle.

### Verdict: FAIL
Stage stays at Technical Setup. Re-run `/gate-check pre-production` after `/test-setup`.

---

## Re-check: 2026-12-22 (after /test-setup)

### Required Artifacts: 9/9 present
- [x] CI test workflow `.github/workflows/tests.yml` — created by `/test-setup`, pushed in 39e7ca7; first run https://github.com/mrtitoong/ichess/actions/runs/50950774080 concluded `success` (checkout, Node 24, `npm ci`, `npm test`, upload)
- All other required items unchanged from the first run (present)

### Recommended still absent
- `design/accessibility-requirements.md`, `design/ux/interaction-patterns.md`, any screen UX spec

### Quality Checks
- [x] ADR sections, 0 Foundation traceability gaps, no deprecated APIs (unchanged)
- [x] ADR-0006 ↔ ADR-0008 `CYCLE` confirmed a false positive by technical-director: the only real edge is adr-0008 -> adr-0006
- [~] No `performance` block in `project.yaml` (draw-call and memory budgets unset)

### Director Panel Assessment
Technical Director: CONCERNS
  Groundwork in place. CI result (now resolved: green). Performance budgets into `project.yaml` before the first Feature story (Stockfish WASM memory). Accessibility / interaction patterns / UX specs needed before UI epics.

Producer: CONCERNS
  All required artifacts present; 0 blocked stories. CI unproven (now resolved: green). Performance budgets; earlier accepted risks stand; TD-001..005 open; retro actions apply from sprint 2.

Panel: 2 of 4 (`workflow: standard`). Creative and Art perspectives not consulted. Set `modes.workflow: full` for the complete panel.

### Verdict: CONCERNS
Chain-of-Verification: 5 questions checked (1 by reading the CI run result from the GitHub API) — verdict unchanged; both directors' CI concern closed by the green run.

### Accepted Risks
- No accessibility requirements, interaction patterns or UX specs (needed before UI epics) — accepted by the user, 2026-12-22
- No performance budgets in `project.yaml`; nothing measured on tablet — accepted by the user, 2026-12-22
- Carried from gates 1–2: no concept prototype, error-theme detector unspiked, optimistic MVP timeline — accepted by the user, 2026-12-22
- TD-001..TD-005 open — accepted by the user, 2026-12-22
