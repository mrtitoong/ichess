# Sprint 2 — 2026-12-22 to 2027-01-04

> Planned 2026-12-22 against the story backlog alone (no milestone defined; no risk register — risks assessed from the sprint contents only).
> PR-SPRINT skipped — Lean mode.
> **Scope basis (retro sprint 1, action 1):** planned by scope, not days. Owner chose the whole remaining Foundation backlog (32 Ready stories) over the `balanced` 6–10 range: Sprint 1 closed 10 stories in ~1 hour of agent time, so owner review time is the real limit.
> **QA plan:** run `/qa-plan sprint` before implementation begins.

## Sprint Goal
Finish the Foundation layer: chess-rules, local-storage, i18n and stockfish-integration epics complete and running under tests (unit, content and e2e), with Stockfish analysing and playing in Node and in the served build.

## Goal Prerequisites
| Needed to show the goal | Status |
|-------------------------|--------|
| Test runner, Playwright projects, tuning gate, event bus | exists (Sprint 1) |
| Vitest `content` project + `tools/gen.mjs` | built by I18N-004 / I18N-005 / I18N-006 |
| Stockfish engine files served from `public/` (WorkerTransport) | built by SF-010 |
| `tests/fixtures/stockfish/midgame-50.json` (authored fixture for SF-011) | **missing** — no story authors it |
| Club tablet run by the owner (SF-011 AC) | **missing** — owner action outside the agent flow |

## Capacity
- Total days: 10 (2 weeks, 1 developer); estimates below are relative size only (Logic ≈ 0.5, Integration ≈ 1), not the capacity limit
- Real limit: owner review of 32 stories
- Buffer: Nice to Have (SF-010, SF-011) defers first

## Tasks

### Must Have (Critical Path)
| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| CR-004 | Queries, copy, undo and SAN/UCI — `production/epics/chess-rules/story-004-queries-copy-undo.md` | gameplay-programmer | 0.5 | CR-003 | Per story |
| CR-005 | Game end on the board — `story-005-board-game-end.md` | gameplay-programmer | 0.5 | CR-003 | Per story |
| CR-006 | Draw rules in auto and fide modes — `story-006-draw-rules.md` | gameplay-programmer | 0.5 | CR-005 | Per story |
| CR-007 | Draw edge cases — `story-007-draw-edge-cases.md` | gameplay-programmer | 0.5 | CR-006 | Per story |
| CR-008 | External events — `story-008-external-events.md` | gameplay-programmer | 0.5 | CR-005 | Per story (AC 19 draw-mode-locked as "no API", ADR-0004 §3) |
| CR-009 | FEN, PGN and engine export — `story-009-exports.md` | gameplay-programmer | 0.5 | CR-005 | Per story |
| CR-010 | free-move mode, creation and moves — `story-010-free-move-create-and-moves.md` | gameplay-programmer | 0.5 | CR-003 | Per story |
| CR-011 | free-move mode, edge cases — `story-011-free-move-edge-cases.md` | gameplay-programmer | 0.5 | CR-010 | Per story |
| LS-001 | Backend interface, namespaces and basic operations — `production/epics/local-storage/story-001-store-basics.md` | engine-programmer | 0.5 | FI-001, FI-006 | Per story |
| LS-002 | Write failures and degraded status — `story-002-write-failures.md` | engine-programmer | 0.5 | LS-001 | Per story |
| LS-003 | open(), timeout, persistence request and status event — `story-003-open-and-status.md` | engine-programmer | 0.5 | LS-001, FI-003 | Per story (adds `storage-status` to EventMap) |
| LS-004 | Corrupt records and schema versions — `story-004-corruption-and-versions.md` | engine-programmer | 0.5 | LS-001 | Per story |
| LS-005 | Schema edge cases, raw format and typed backend — `story-005-schema-edges-and-format.md` | engine-programmer | 0.5 | LS-004 | Per story |
| LS-006 | IndexedDB backend and Web Locks tab guard — `story-006-indexeddb-and-tab-guard.md` | engine-programmer | 1 | LS-003, FI-004 | Per story |
| LS-007 | Browser edge cases: tab guard off, quota, corrupt record — `story-007-browser-edge-cases.md` | engine-programmer | 1 | LS-006 | Per story (quota-fill method unsourced — record choice) |

### Should Have
| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| I18N-001 | createI18n, lookup and parameters — `production/epics/i18n/story-001-lookup-and-params.md` | engine-programmer | 0.5 | FI-001 | Per story |
| I18N-002 | Plurals, escapes and plain text — `story-002-plurals-escapes-text.md` | engine-programmer | 0.5 | I18N-001 | Per story |
| I18N-003 | Missing keys, fallback and the dev marker — `story-003-missing-keys-and-dev-marker.md` | engine-programmer | 0.5 | I18N-001 | Per story |
| I18N-004 | Generated key types and tables — `story-004-generated-key-types.md` | engine-programmer | 1 | I18N-001 | Per story |
| I18N-005 | String file checks and the content project — `story-005-string-file-checks.md` | engine-programmer | 0.5 | I18N-004, FI-006 | Per story |
| I18N-006 | gen script and the dist marker check — `story-006-gen-and-dist-check.md` | devops-engineer | 1 | I18N-003, I18N-004 | Per story |
| SF-001 | Engine core, load handshake and load timeout — `production/epics/stockfish-integration/story-001-engine-core-load.md` | engine-programmer | 0.5 | FI-001, FI-006 | Per story |
| SF-002 | Request validation before the queue — `story-002-request-validation.md` | engine-programmer | 0.5 | SF-001, CR-002, CR-005 | Per story |
| SF-003 | analyse UCI sequence and results — `story-003-analyse-sequence.md` | engine-programmer | 0.5 | SF-001, CR-003 | Per story |
| SF-004 | Shared FIFO queue and owner supersede — `story-004-queue-and-owners.md` | engine-programmer | 0.5 | SF-001 | Per story |
| SF-005 | Crash and restart — `story-005-crash-restart.md` | engine-programmer | 0.5 | SF-001 | Per story |
| SF-006 | Bot loss formula and candidate set — `story-006-bot-candidate-selection.md` | ai-programmer | 0.5 | SF-001 | Per story |
| SF-007 | play request — `story-007-play-request.md` | ai-programmer | 0.5 | SF-006 | Per story |
| SF-008 | play fallbacks, illegal moves and F4 — `story-008-play-fallbacks.md` | ai-programmer | 0.5 | SF-007, CR-003 | Per story |
| SF-009 | NodeTransport and the real engine under Vitest — `story-009-node-transport-real-engine.md` | engine-programmer | 1 | SF-003 | Per story (picks Vitest include vs project) |

### Nice to Have
| ID | Task | Agent/Owner | Est. Days | Dependencies | Acceptance Criteria |
|----|------|-------------|-----------|-------------|-------------------|
| SF-010 | Browser packaging, WorkerTransport and E2E — `story-010-browser-packaging-e2e.md` | engine-programmer | 1 | SF-005, FI-004 | Per story (browser crash method unsourced — record choice, never weaken the check) |
| SF-011 | Club tablet performance — `story-011-tablet-performance.md` | engine-programmer + owner | 1 | SF-010, fixture `midgame-50.json` | Per story — **needs missing fixture + owner tablet run** |

## Carryover from Previous Sprint
| Task | Reason | New Estimate |
|------|--------|-------------|
| — | Sprint 1 closed 10/10 | — |

## Risks
| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Owner review load: 32 stories in one sprint | High | Medium | Stories close in dependency order and commit one by one; owner can review per epic |
| Missing prerequisite: `tests/fixtures/stockfish/midgame-50.json` (no story authors it) | Certain | Low | SF-011 is Nice to Have; author the fixture via `/create-stories` or in SF-011 readiness with the owner |
| Missing prerequisite: owner tablet run for SF-011 | High | Low | Same as above; SF-011 may close Blocked and carry over |
| Worker crash in the browser may not surface as an `error` event (SF-010) | Medium | Medium | Story says report rather than weaken; ADR-0003 amendment if confirmed |
| Stockfish GPL licence still an Open Decision | — | Low (release gate only) | Not needed for this sprint; tracked in the stockfish-integration epic |
| Vitest real-engine tests slow the suite / CI (SF-009) | Medium | Low | SF-009 chooses include vs separate project; keep the unit project fast |

## Dependencies on External Factors
- Owner: club tablet run (SF-011). GPL release decision (release gate, not this sprint).

## Definition of Done for this Sprint
- [ ] All Must Have tasks completed
- [ ] All tasks pass acceptance criteria
- [ ] QA plan exists (`production/qa/qa-plan-sprint-002-[date].md`, from `/qa-plan sprint`)
- [ ] All Logic/Integration stories have passing unit/integration tests
- [ ] Smoke check passed (`/smoke-check sprint`)
- [ ] QA sign-off report: APPROVED or APPROVED WITH CONDITIONS (`/team-qa sprint`)
- [ ] No S1 or S2 bugs in delivered features
- [ ] Design documents updated for any deviations
- [ ] Code reviewed and merged
- [ ] CI green on `main` after the last story
