# Sprint 1 — 2026-12-22 to 2027-01-04

> Planned 2026-12-21 against the story backlog alone (no milestone defined; no risk register).
> PR-SPRINT skipped — Lean mode.
> **QA plan:** run `/qa-plan sprint` before implementation begins.

## Sprint Goal
Foundation infrastructure stands up (new project skeleton, layer import guard, event bus, three Playwright projects, tuning build gate) and the first chess-rules logic slice (create a game, apply moves) runs under tests.

## Goal Prerequisites
| Needed to show the goal | Status |
|-------------------------|--------|
| App boot page (`index.html` → `src/app/main.ts`) | built by FI-001 |
| `tools/serve-subpath.mjs` (sub-path test server) | built by FI-004 |
| `data/tuning/tuning.json` + `TuningConfig` | built by FI-006 |

## Capacity
- Total days: 10 (2 weeks, full-time, 1 developer)
- Buffer (20%): 2 days reserved for unplanned work
- Available: 8 days
- Estimate conversion: S ≈ 0.5 day, M ≈ 1 day, L ≈ several days

## Tasks

### Must Have (Critical Path)
| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| FI-001 | Project skeleton — `production/epics/foundation-infrastructure/story-001-project-skeleton.md` | engine-programmer | 1 | — | Template sample removed; layer folders with `index.ts`; `vite.config.ts` per ADR-0002; `@types/node` + `tsconfig.node.json` in both builds |
| FI-002 | Layer import guard — `story-002-layer-import-guard.md` | engine-programmer | 1 | FI-001 | Per story (ADR-0001 layer rules enforced) |
| FI-003 | Event bus + EventMap — `story-003-event-bus.md` | engine-programmer | 1 | FI-001 | Per story (typed bus, kebab-case keys) |
| FI-004 | Playwright projects — `story-004-playwright-projects.md` | devops-engineer | 1 | FI-001 | served / subpath / boot projects; `smoke` passes with no `dist/`; no port or prefix in specs |
| FI-005 | Tuning validator — `story-005-tuning-validator.md` | engine-programmer | 1 | FI-001 | Per story (`validateTuning`, ADR-0008) |
| FI-006 | Tuning data + build gate — `story-006-tuning-data-and-gate.md` | engine-programmer | 1 | FI-001, FI-005 | Bad value stops both builds before `dist/`; prints 7 unsourced keys; passes under Windows `cmd` |

### Should Have
| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| CR-001 | Create game + FEN checks — `production/epics/chess-rules/story-001-create-game-fen-checks.md` | gameplay-programmer | 1 | FI-001 | GDD AC 1–4 |
| CR-003 | Apply moves — `story-003-apply-moves.md` | gameplay-programmer | 1 | CR-001 | Per story |

### Nice to Have
| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| CR-002 | FEN checks part 2 — `story-002-fen-checks-part-2.md` | gameplay-programmer | 0.5 | CR-001 | Per story |
| LS-008 | IdSource — `production/epics/local-storage/story-008-id-source.md` | engine-programmer | 0.5 | FI-001 | Per story |

Must + Should = 8 days (= available). Nice to Have (1 day) draws on the buffer and defers first.

## Carryover from Previous Sprint
| Task | Reason | New Estimate |
|------|--------|-------------|
| — | First sprint | — |

## Risks
| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Vite 8 (Rolldown) / TS 7 are post-cutoff; config written from memory may be wrong | Medium | Medium | Read `docs/engine-reference/web/breaking-changes.md` before FI-001; reuse findings of ADR-0002/0006/0008 spikes |
| No velocity yet — estimates uncalibrated | High | Low | Should/Nice stories defer to Sprint 2; record actual time per story for velocity |
| Tuning gate must run under Windows `cmd` | Low | Medium | ADR-0008 spike already passed via npm in cmd.exe |
| 7 unsourced tuning ranges | — | Low | FI-006 prints them, does not block; still an owner open question |

## Dependencies on External Factors
- None. Tablet runs and the GPL release decision (stockfish-integration 011) are outside this sprint.

## Definition of Done for this Sprint
- [ ] All Must Have tasks completed
- [ ] All tasks pass acceptance criteria
- [ ] QA plan exists (`production/qa/qa-plan-sprint-001-[date].md`, from `/qa-plan sprint`)
- [ ] All Logic/Integration stories have passing unit/integration tests
- [ ] Smoke check passed (`/smoke-check sprint`)
- [ ] QA sign-off report: APPROVED or APPROVED WITH CONDITIONS (`/team-qa sprint`)
- [ ] No S1 or S2 bugs in delivered features
- [ ] Design documents updated for any deviations
- [ ] Code reviewed and merged
