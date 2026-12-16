## Architecture Review Report
Date: 2026-12-11
Mode: full
Workflow: standard
Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
GDDs Reviewed: 15 MVP system GDDs (+ game-concept.md, systems-index.md as context)
ADRs Reviewed: 7 (ADR-0001 … ADR-0007, all `Proposed`)

Reviewed-Content-Hash: docs/architecture/adr-0001-layers-event-bus.md 36c228cd2ed12ca364d925f13fd84446c7df0871
Reviewed-Content-Hash: docs/architecture/adr-0002-build-packaging-release.md bec9e4f04b7ffe8cee835d405f4a2b7a5861faf9
Reviewed-Content-Hash: docs/architecture/adr-0003-stockfish-engine.md c0fd57398f975d1516fcdefa133d6e4541337304
Reviewed-Content-Hash: docs/architecture/adr-0004-chess-rules-wrapper.md d165dc3ac1252ba035ca7a05cbe6aa700163cfb2
Reviewed-Content-Hash: docs/architecture/adr-0005-local-storage.md 59fd613f7ea288ce3f9dcf60c404ba56e427fa2f
Reviewed-Content-Hash: docs/architecture/adr-0006-curriculum-data.md bf6af4d284bd222748aa025d2fff96e3858a2fdc
Reviewed-Content-Hash: docs/architecture/adr-0007-i18n.md b02485c34855db6b871d6cddf177e79ea5ca1681
Reviewed-Content-Hash: design/gdd/ai-opponent.md e1b80ae24f03af0e0336f050b4fc1c80560d4ecb
Reviewed-Content-Hash: design/gdd/chess-rules.md 5ebad5a20e6e884c93682f884231ee9d47527089
Reviewed-Content-Hash: design/gdd/consequence-replay.md b4b8f62f770fccf752220d860457e5b10ebf30c6
Reviewed-Content-Hash: design/gdd/curriculum.md 8d39aa23f89d4eca2eeb27843d9de7f2fde5f98e
Reviewed-Content-Hash: design/gdd/feedback-audio.md 687d9646e71e33ec26ea1815d17b942b315215a1
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-08.md cffde0a4c5dc78f0063ce9cdac426563ffaade2e
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-09.md d282a07c0ea50c244da8d6e5be44c3e19c479410
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-10.md f7bdf450d680b9bb995e8eaff7842639e28af1d4
Reviewed-Content-Hash: design/gdd/home-navigation.md 49d21838733aa8b0271046c40d6a73d6a7d22deb
Reviewed-Content-Hash: design/gdd/i18n.md 03363d9894c08e8297e2844f2895f84e3e49d8a2
Reviewed-Content-Hash: design/gdd/interactive-board.md 7efb6ce288d5ea1c43e46e566aa391d67d27e722
Reviewed-Content-Hash: design/gdd/lesson-runner.md fddea75dd2399132d0783a151d22f7a03aff3718
Reviewed-Content-Hash: design/gdd/local-storage.md 1ec4816caa10a4a564c2eb605caf58911be95faa
Reviewed-Content-Hash: design/gdd/mastery-check.md e0ce5f933c842ad426e15a75d263d152fa50220a
Reviewed-Content-Hash: design/gdd/mistake-detection.md 579b26cf421e1dad8730fb9580405dff009a6bd4
Reviewed-Content-Hash: design/gdd/mistake-log.md 77afa660a1f790bbb8ca8146c079039055187d98
Reviewed-Content-Hash: design/gdd/post-game-analysis.md 497793e9822af297567c284c54d1c55b0a341593
Reviewed-Content-Hash: design/gdd/stockfish-integration.md f1406986a378aa8a2f5cc0e3080b4fcc62fc3e79
Reviewed-Content-Hash: design/gdd/systems-index.md ec4fd4a14102415b50c1543953269ebfcbbccf00
Reviewed-Content-Hash: docs/architecture/tr-registry.yaml 8c13e966a7c453fe42e62e265cc50b0d9660f3cc
Reviewed-Content-Hash: docs/architecture/architecture.md 0fb478a7b3e4d66a686dbd37bc578f720b2f173a
Reviewed-Content-Hash: docs/engine-reference/web/VERSION.md b8d31bec4fcec09d67c8cd16d48c7defd76177d4
Reviewed-Content-Hash: docs/engine-reference/web/breaking-changes.md 0b9fe8a9f3edd92f2e48eb8956038366b4bb1d97
Reviewed-Content-Hash: docs/engine-reference/web/current-best-practices.md 24e89268200a118b8ec78ab2e31b7e9e2f8374ea
Reviewed-Content-Hash: docs/engine-reference/web/deprecated-apis.md 4811d5d832a2f70f755cc3724d7f32b386f11740
Reviewed-Content-Hash: docs/engine-reference/web/phaser.md 7b5a7e9ee74fdec8db14d195cdc2d0e298639d16
Reviewed-Content-Hash: docs/engine-reference/web/pixijs.md 3bca6bc9754c6dd9e3e078e775b951e2d61a17fa
Reviewed-Content-Hash: docs/engine-reference/web/threejs.md a0657198ca81ec6a97d0b5692e878256c2cce43e
Reviewed-Content-Hash: project.yaml 2a99f636f51d8cdbd0a168c772b0b4ad9589f829
Reviewed-Content-Hash: .claude/docs/technical-preferences.md d8d53512375a2f795f20b3493679059da480dd88
Reviewed-Content-Hash: .claude/skills/architecture-review/SKILL.md 8c1dd9d6f27f396e3b769b939de27d780d7c486a
Reviewed-Content-Hash: .claude/skills/architecture-review/references/1-load.md 9a65759ebdbb2cb1f9744775bfed18cb25e76347
Reviewed-Content-Hash: .claude/skills/architecture-review/references/2-extract-requirements.md d08ea0b0e9ab9760b0d8bfe0cd9115f0bc40f8e2
Reviewed-Content-Hash: .claude/skills/architecture-review/references/3-traceability.md bb7b6b65c5e5e5b8869fa692413aa831615dede7
Reviewed-Content-Hash: .claude/skills/architecture-review/references/4-conflicts.md 0d30f8173b23248a32523a365b606dd1ce9642ab
Reviewed-Content-Hash: .claude/skills/architecture-review/references/5-engine.md 9a0de3ccca214e473e9433450462e0c6e57f9de2
Reviewed-Content-Hash: .claude/skills/architecture-review/references/6-document-coverage.md dcce78482ec2ce60048989b6f9d1f797dd0a9a0e
Reviewed-Content-Hash: .claude/skills/architecture-review/references/7-report.md a43e17378df952791974dab5f10d7a98c16156fe
Reviewed-Content-Hash: .claude/skills/architecture-review/references/8-write.md bf6d8946fc7b9e19eda7f65503a5c8f593a0d2b1
Reviewed-Content-Hash: .claude/skills/architecture-review/references/9-handoff.md ade419da14b200ae3bc8d00ed3f2c04707a6275b
Reviewed-Content-Hash: .claude/skills/architecture-review/references/lens-engine.md d7770f2737d185cf51a338aaf550fa01b773fb07

Reading depth: ADRs — Status, Decision, Engine Compatibility, ADR Dependencies,
GDD Requirements Addressed, Performance Implications (all 7); ADR-0001 whole.
architecture.md whole. GDDs — the provisional baseline in architecture.md
(system-level) plus targeted greps across all 15 GDDs for timing budgets ([Perf]
ACs), build-time checks ("build thất bại" / "lúc build"), routing/URL, export,
accessibility. GDD Detailed Design sections were not read whole: requirements
below are system-level, not one row per Core Rule.

Freshness check: RECEIPT: NONE — no prior report; this is the first.

---

### Traceability Summary
Total requirements: 29 (22 provisional baseline IDs from architecture.md + 7 new)
✅ Covered (Accepted ADR): 0
🟡 Covered (Proposed ADR): 13
⚠️ Partial: 8
❌ Gaps: 8

### Traceability Matrix

| Requirement ID | GDD | Requirement | ADR Coverage | Status |
|---|---|---|---|---|
| TR-chess-rules-001 | chess-rules | Wrap chess.js 1.4.0; systems exchange FEN and UCI only | ADR-0004, ADR-0001 §2 | 🟡 |
| TR-chess-rules-002 | chess-rules | `free-move` exercise mode | ADR-0004 §5 | 🟡 |
| TR-stockfish-001 | stockfish-integration | Stockfish 19 lite WASM, single-thread, one Worker | ADR-0002, ADR-0003 | 🟡 |
| TR-stockfish-002 | stockfish-integration | Worker + wasm packaging under Vite 8; GPL-3.0 | ADR-0002 (packaging); ADR-0003 §8 leaves licence an Open Decision | ⚠️ licence undecided |
| TR-stockfish-003 | stockfish-integration | Weakening layer `beginner-1…4`; shared FIFO with owner supersede | ADR-0003 §2, §5 | 🟡 |
| TR-board-001 | interactive-board | Board and pieces rendered in SVG + DOM | architecture.md Technology Decisions only; no ADR | ❌ |
| TR-board-002 | interactive-board | Pointer/touch/keyboard input; modes `play`/`view`/`select`; `move-played` / `move-landed` | ADR-0001 (events in `EventMap`) only; input handling undecided | ⚠️ |
| TR-board-003 | interactive-board | Colour-blind-safe annotation layer; slide animation; reduced motion | — | ❌ |
| TR-board-004 (new) | interactive-board | F2 animation constants (`anim_*_ms`, `view_anim_ms`, `return_anim_ms`) from data; build fails when `anim_max_ms`/`view_anim_ms` > `ply_delay_ms` or `return_anim_ms` > `anim_max_ms`; input feedback ≤ 100 ms | — | ❌ |
| TR-curriculum-001 | curriculum | Lesson data in files, validated at build | ADR-0006 §4 | 🟡 |
| TR-curriculum-002 | curriculum | File format and loading strategy | ADR-0006 §1–3 | 🟡 |
| TR-mistake-detection-001 | mistake-detection | 3 mistake types; test-position suite; scan contract | ADR-0001 (edge), ADR-0003 (`analyse`); final call signatures open (architecture OQ 5) | ⚠️ |
| TR-mistake-detection-002 (new) | mistake-detection | Tuning constants from data; data file rejected at build on constraint violation (AC 15) | — | ❌ |
| TR-mistake-detection-003 (new) | mistake-detection | Rules part ≤ 50 ms per move on PC (AC 31) | ADR-0004 Performance (qualitative, no number) | ⚠️ |
| TR-consequence-replay-001 | consequence-replay | Replay on a game copy via board `showFrame` | ADR-0004 `copy`; ADR-0001 edges; `showFrame` contract only in architecture.md | ⚠️ |
| TR-consequence-replay-002 (new) | consequence-replay | Tuning constants from data; build rejects `replay_max_plies < 3` and auto-play over `auto_play_max_ms` (AC 38) | — | ❌ |
| TR-lesson-runner-001 | lesson-runner | Exercise state machine; events `exercise-result`, `practice-complete`, `check-graded` | ADR-0001 §4 bus; `exercise-result` / `check-graded` payloads TBD (architecture OQ 5) | ⚠️ |
| TR-mastery-001 | mastery-check | Unlock and pass state, persisted | ADR-0005, ADR-0001 | 🟡 |
| TR-mastery-002 (new) | mastery-check | `pass_pct` from data; build fails outside 51–100 (AC 17) | — | ❌ |
| TR-ai-opponent-001 | ai-opponent | Game-session controller; emits `game-ended`, `scan-finished`; AC 12 ordering | ADR-0001 §4, ADR-0003, ADR-0005 §6 (`gameId`) | 🟡 |
| TR-ai-opponent-002 (new) | ai-opponent | Coached: learner move → bot move median ≤ 1000 ms, max ≤ 4600 ms on PC (AC 29) | ADR-0003 Performance (spike numbers per search; no budget split across analyse + play) | ⚠️ |
| TR-post-game-001 | post-game-analysis | Mistake list by topic linking to lessons | ADR-0006 `lessonForTopic`, ADR-0001 edges | 🟡 |
| TR-local-storage-001 | local-storage | Browser storage, whole-record writes, other-tab detection, quota | ADR-0005 | 🟡 |
| TR-mistake-log-001 | mistake-log | Per-game records, before/after metric, JSON export file per device | ADR-0005 (store, `deviceId`, `max_games`); export-file mechanism undecided | ⚠️ |
| TR-i18n-001 | i18n | String keys, file format, plurals, build-time key checks | ADR-0007 | 🟡 |
| TR-home-001 | home-navigation | Single screen router, 7 screens | ADR-0001 §5 | 🟡 |
| TR-home-002 (new) | home-navigation | Screen routing: URL or not, browser Back button (GDD: "becomes an ADR … before code", OQ 1) | — (architecture.md defers "URL routing rules" to `/ux-design`) | ❌ |
| TR-audio-001 | feedback-audio | Web Audio; unlock on `pointerup`/`click`/`keydown`; persisted mute | — (Required ADR #9 not written) | ❌ |
| TR-build-001 | CLAUDE.md, project.yaml | `build:single` vs Stockfish worker/wasm conflict | ADR-0002 §5 | 🟡 |

### Coverage Gaps (no ADR exists)

❌ TR-board-001, TR-board-003 (+ TR-board-002 partial): interactive-board → Board
   Suggested ADR: `/architecture-decision board rendering, input and animation` (Required ADR #8)
   Domain: UI / Rendering / Input · Engine Risk: MEDIUM (Pointer Events sourced; WAAPI/CSS animation and `prefers-reduced-motion` NOT SOURCEABLE)
   Layer: **Core**

❌ TR-board-004, TR-mistake-detection-002, TR-consequence-replay-002, TR-mastery-002:
   one cross-cutting gap, to be closed by ONE shared ADR (owner decision 2026-12-11) — where non-curriculum tuning constants live and how their
   cross-constraints fail the build. ADR-0003 says "read from data", ADR-0005 "one
   config file", ADR-0006 covers only `curriculum.json` limits.
   Suggested ADR: `/architecture-decision tuning data and build-time constant checks`
   Domain: Data / Build · Engine Risk: LOW (reuses ADR-0006's Vitest `content` project pattern)
   Layer: Foundation (shared mechanism)

❌ TR-home-002: home-navigation → routing, URL, Back
   Suggested ADR: `/architecture-decision screen routing and browser Back`
   Domain: UI · Engine Risk: NOT SOURCEABLE (hash/History routing not in the engine reference)
   Decision (owner, 2026-12-11): an ADR before code, as the GDD says; architecture.md's "defer to `/ux-design`" line is to be corrected.

❌ TR-audio-001: feedback-audio
   Suggested ADR: `/architecture-decision feedback audio` (Required ADR #9)
   Domain: Audio · Engine Risk: LOW (unlock rules sourced; sound sources/licences NOT SOURCEABLE)

### Cross-ADR Conflicts

Known conflict-prone areas: none recorded (`docs/consistency-failures.md` does not exist).

## Conflict 1: ADR-0006 vs ADR-0007 — 🔴 DEPENDENCY CYCLE
Type: Dependency
ADR-0006 claims: Depends On "ADR-0007 i18n (missing-key check) — not yet written"; its Enables row also lists ADR-0007.
ADR-0007 claims: Depends On ADR-0006 (Vitest `content` project, generated files) and amends ADR-0006 Decision 6.
Impact: `adr-dep-graph.sh` reports `CYCLE: adr-0006 -> adr-0007 -> adr-0006`; neither can be placed in an implementation order. The ADR-0006 line was written before ADR-0007 existed and is stale.
Resolution options:
  1. (Recommended) Edit ADR-0006 Depends On: drop ADR-0007; add "Amended by ADR-0007 (scripts → `gen`, key existence check)" to Related/Ordering Note.
  2. Merge the i18n key check into ADR-0006 and make ADR-0007 not depend on ADR-0006 (larger rewrite, not recommended).

## Conflict 2: ADR-0001 vs ADR-0006 (and ADR-0003) — test/tool type-checking setup
Type: Integration (dependency pin + config)
ADR-0001 claims: `@types/node` **24.19.4** exact (Node 24 line); a `tsconfig.test.json` (include `tests`, `src`; types `vite/client`, `node`) checked in `build`'s type step.
ADR-0006 claims: `@types/node` "version matching **Node 22**"; a `tsconfig.node.json` for `tests/` and `tools/` with `types: ["node"]`, "run both configs in build" — yet its own `build` script runs only `tsc --noEmit` (root config).
ADR-0003 claims: "a separate test tsconfig with `types: ["node"]`".
Impact: the first story must invent which version and which config(s); `tests/` would be covered by two configs with different `types`; `build` as written type-checks neither.
Resolution options:
  1. (Recommended) One `tsconfig.node.json` (include `tests`, `tools`, `src`; types `vite/client`, `node`), `@types/node` 24.19.4 per ADR-0001 (owner decision 2026-12-10); amend ADR-0001 and ADR-0006 to name it and add `tsc --noEmit -p tsconfig.node.json` to `build`.
  2. Keep two configs (`tsconfig.test.json` for tests, `tsconfig.node.json` for tools) with disjoint `include`, one `@types/node` pin, both in `build`.

### ADR Dependency Order

Script output (`adr-dep-graph.sh`): 7 ADRs, 12 edges, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`.
🔴 DEPENDENCY CYCLE: ADR-0006 → ADR-0007 → ADR-0006 (Conflict 1; cut the ADR-0006 → ADR-0007 edge).

Edges the script cannot see (dependency text not in `ADR-NNNN` form or missing):
- ⚠️ ADR-0003 Depends On says "ADR 4, chess.js `rules` wrapper (not yet written)". ADR-0004 now exists, and ADR-0004 says it Enables ADR-0003. The missing `ADR-0004` token puts ADR-0003 before ADR-0004 in `ORDER:`, which is wrong.
- ⚠️ ADR-0001 says it Enables ADR-0002 and ADR-0003, but neither lists ADR-0001 in Depends On.

Recommended implementation order (after fixing the two items above):
Foundation (no dependencies):
  1. ADR-0001: Layers, event bus, composition root
  2. ADR-0002: Build, packaging and release
Depends on Foundation:
  3. ADR-0004: chess.js rules wrapper (requires ADR-0001)
  4. ADR-0005: Local storage and identifiers (requires ADR-0001, ADR-0002)
  5. ADR-0003: Stockfish engine (requires ADR-0002, ADR-0004)
Feature / content layer:
  6. ADR-0006: Curriculum data (requires ADR-0001, 0002, 0003, 0004)
  7. ADR-0007: i18n (requires ADR-0001, 0002, 0006)

Unresolved dependencies: every edge points at a `Proposed` ADR. All seven are Proposed, so none can be safely implemented until its dependencies are Accepted; accept in the order above.

### GDD Revision Flags
None — all GDD assumptions are consistent with verified engine behaviour. (The two places where ADRs diverged from GDDs — ADR-0003 dropping `evaluate`, ADR-0005 `tabGuard: 'off'` — were already synced into `stockfish-integration.md` and `local-storage.md`.)

### Engine Compatibility Issues

Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
ADRs with Engine Compatibility section: 7 / 7

Deprecated API References: none. (ADR-0002 explicitly avoids `worker.rolldownOptions`/`rollupOptions`; no ADR uses Vitest `workspace`, `baseUrl`, `moduleResolution: node`, or `asserts`.)

Stale Version References: none — every ADR names Vite 8.3.4 / TS 7.0.2 / Vitest 5.0.5. ADR-0006 and ADR-0007 cite Vite docs showing 8.4.2 and say so.

Post-Cutoff API Conflicts: none between ADRs. Open item: ADR-0006 puts Vitest 5 `projects` in the `test` block of `vite.config.ts`; `breaking-changes.md` describes `projects` "written in `vitest.config.ts`". ADR-0006 lists this as Verification Required (4) — keep it there; unverified.

Library pins not yet in `package.json`: `chess.js` 1.4.0 (ADR-0004), `stockfish` 19.0.1 (ADR-0003), `@types/node` (ADR-0001/0006). Expected — migration steps of each ADR.

### Engine Specialist Findings (lead-programmer lens, Web)

1. **ADR-0001 × ADR-0006/0007 — import test vs `data/` imports.** `layers.test.ts` resolves every relative specifier under `src/` to `<layer>/<module>` and fails on anything else. ADR-0006's generated `lessons.generated.ts` and ADR-0007's string-table imports import JSON from `data/…`, outside every layer. ADR-0001 does not say whether that is allowed, so the test as specified either fails on the first generated file or the story author invents an exception. Fix: add to ADR-0001 §2/§3 "imports of `data/**/*.json` are allowed only from `core/curriculum/generated/` and `foundation/i18n` (generated files)". Reference: ADR-0001 §3, ADR-0006 §3, ADR-0007 §2 (internal).
2. **ADR-0002 × ADR-0005/0006 — `test:e2e` builds only `dist-single/`.** ADR-0002 §6 says engine checks run against `vite preview` of `dist/`; ADR-0005 Validation 1–3 (lock release on crash, two tabs, reload) need a served origin too (IndexedDB / Web Locks on `file://` are unverified, ADR-0005 VR 4). ADR-0006 §6 says `test:e2e` "calls `build:single` and inherits the step". No ADR names the script or the Playwright `webServer` that builds and serves `dist/`. Fix: amend ADR-0002 Key Interfaces with an e2e script that runs `build` and a preview server, and tag which specs use which build. Reference: `current-best-practices.md` (`file://`), ADR-0002 §6.
3. **ADR-0003 — performance budget for coached play unallocated.** ai-opponent AC 29 wants median ≤ 1000 ms from learner move to bot move. In coached mode the single FIFO serialises `analyse` of the position after the learner move and then `play`; the spike measured 150–800 ms per depth-14 search on desktop, so two searches land at 300–1600 ms before animation. Median may hold; nothing allocates it. Fix: state the split (e.g. `analysis_time_cap_ms` + `play_time_cap_ms` ≤ ~900 ms) in ADR-0003 or the ai-opponent story, and measure on PC and tablet. Reference: ADR-0003 Performance, spike README (unverified on tablets).
4. Confirmed: no ADR relies on Vite 8 worker bundling (`?worker`, `worker.rolldownOptions`) — the classic-worker-by-URL choice sidesteps the HIGH-risk Rolldown change (`breaking-changes.md` Vite 7 → 8).
5. Confirmed: ADR-0001's regex import scanner is the right call under TS 7 (no JS API, `breaking-changes.md`).

### Architecture Document Coverage

- Every MVP system from `systems-index.md` (#1–#14, #16) appears in the layer map. No orphaned architecture: `events`, `app`, `shared-types` are infrastructure modules declared by ADR-0001.
- **Stale sections** (written before the ADRs existed):
  - Document Status: "ADRs Referenced: none. No ADR exists yet".
  - ADR Audit: "did not run … 0 of 22 covered" — superseded by this review.
  - Required ADRs: #1–#5 not marked as written (only #6, #7, #10 are).
  - Open Question 1 (worker under Vite 8) and 8 (worker tsconfig) — answered by the spike + ADR-0002/0003; still listed open.
  - §API Boundaries/curriculum: `lessonForTopic(topic, learnerLevel)` vs ADR-0006 `lessonForTopic(topic, learnerLevelOrder) → { lesson, aboveLevel }`.
- **Missing data flows:** tuning-data load path; mistake-log export (file download); screen routing / URL / Back.
- **API gap:** `exercise-result` payload `{ /* TBD */ }` (OQ 5) — audio and mastery consume it.
- Minor ADR staleness: ADR-0006 Implementation Guidelines still say `content:index` (renamed `gen` by ADR-0007); ADR-0005 says its forbidden pattern is "not yet in the registry" — `docs/registry/architecture.yaml` already has it.

---

### Verdict: FAIL

Why FAIL rather than CONCERNS (rubric: "critical gaps — Foundation/Core requirements uncovered — or blocking cross-ADR conflicts"):
- Core-layer gap: board rendering, input and animation (TR-board-001/003/004) have no ADR.
- Blocking conflict: the ADR-0006 ↔ ADR-0007 dependency cycle.
Even with both fixed, the verdict is capped at CONCERNS: all 7 ADRs are `Proposed`.

Most blockers are small text fixes; the real work is two or three new ADRs.

### Blocking Issues (must resolve before PASS)
1. Break the ADR-0006 → ADR-0007 cycle (Conflict 1).
2. Fix ADR-0003 Depends On to name ADR-0004 (wrong implementation order otherwise).
3. Resolve the `@types/node` / test tsconfig conflict (Conflict 2).
4. Write the Board ADR (#8) — Core layer.
5. Accept ADRs in dependency order (`/architecture-decision accept ADR-NNNN`), each after its Validation Criteria / spike evidence.

### Required ADRs
1. Tuning data and build-time constant checks (Foundation; covers 4 GDDs) — before the first Feature story.
2. Board: SVG rendering, pointer/keyboard input, animation, reduced motion (#8, Core) — before board code.
3. Screen routing, URL, browser Back (home-navigation OQ 1) — before home code (owner decision 2026-12-11).
4. Feedback audio (#9) — before audio code.
5. (Amendments, not new ADRs) ADR-0001 `data/` imports rule; ADR-0002 e2e script; ADR-0003 coached latency split; mistake-log export mechanism (amend ADR-0005 or the mistake-log story).
