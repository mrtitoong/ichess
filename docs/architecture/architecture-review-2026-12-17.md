## Architecture Review Report
Date: 2026-12-17
Mode: full
Workflow: standard
Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
GDDs Reviewed: 15 MVP system GDDs (+ game-concept.md, systems-index.md as context)
ADRs Reviewed: 9 (ADR-0001 … ADR-0009, all `Proposed`)

Reviewed-Content-Hash: docs/architecture/adr-0001-layers-event-bus.md 1fb27aabf8f4b3fd079cb505bccbe034b1ded3a7
Reviewed-Content-Hash: docs/architecture/adr-0002-build-packaging-release.md eeadb6f9f299b89671000533a6b5f72f3e9a2a71
Reviewed-Content-Hash: docs/architecture/adr-0003-stockfish-engine.md 943b2f81183e583c06cb14e6ce41dd7d5e04e908
Reviewed-Content-Hash: docs/architecture/adr-0004-chess-rules-wrapper.md d165dc3ac1252ba035ca7a05cbe6aa700163cfb2
Reviewed-Content-Hash: docs/architecture/adr-0005-local-storage.md e84b11cfd8a7ac75a530525f8679597ae4a0ac2a
Reviewed-Content-Hash: docs/architecture/adr-0006-curriculum-data.md 0dd95be0228ab167d1e0913fa967dfc4d509aae6
Reviewed-Content-Hash: docs/architecture/adr-0007-i18n.md b02485c34855db6b871d6cddf177e79ea5ca1681
Reviewed-Content-Hash: docs/architecture/adr-0008-tuning-data.md e98fecd5080c9564a3cc04db26cda881e00b9303
Reviewed-Content-Hash: docs/architecture/adr-0009-board-input-animation.md 30cd6f75d2aa609d81043435b8ba7724d6ffcc66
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
Reviewed-Content-Hash: design/gdd/interactive-board.md 86f8c65bfab2fabf7cd7eaa037c067f4d27ecc7d
Reviewed-Content-Hash: design/gdd/lesson-runner.md fddea75dd2399132d0783a151d22f7a03aff3718
Reviewed-Content-Hash: design/gdd/local-storage.md 1ec4816caa10a4a564c2eb605caf58911be95faa
Reviewed-Content-Hash: design/gdd/mastery-check.md e0ce5f933c842ad426e15a75d263d152fa50220a
Reviewed-Content-Hash: design/gdd/mistake-detection.md 8724abf781d921b22f9b5b0ee084d54e7f6ffaff
Reviewed-Content-Hash: design/gdd/mistake-log.md 77afa660a1f790bbb8ca8146c079039055187d98
Reviewed-Content-Hash: design/gdd/post-game-analysis.md 497793e9822af297567c284c54d1c55b0a341593
Reviewed-Content-Hash: design/gdd/stockfish-integration.md f1406986a378aa8a2f5cc0e3080b4fcc62fc3e79
Reviewed-Content-Hash: design/gdd/systems-index.md ec4fd4a14102415b50c1543953269ebfcbbccf00
Reviewed-Content-Hash: docs/architecture/tr-registry.yaml 8b22649f4607ca0be111d33bb85ae3e87f399306
Reviewed-Content-Hash: docs/architecture/architecture.md 176a7eb9cc6581a15a20ade14be3c703e2faf9ce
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

Not stamped: `docs/engine-reference/web/modules/*.md` (matched no file — the web engine reference is flat by design; no web `modules/` folder exists, so no document class was skipped), `docs/consistency-failures.md` (does not exist).

---

### Freshness

Prior report 2026-12-11 (full, standard, FAIL) did not cover this run: NEW ADR-0008, ADR-0009; CHANGED ADR-0001, 0002, 0003, 0005, 0006, architecture.md, interactive-board.md, mistake-detection.md. The two GDD changes only point open questions at ADR-0008/0009; no new technical requirements, no new TR-IDs.

### Traceability Summary
Total requirements: 29
✅ Covered (Accepted): 0
🟡 Covered (Proposed): 21 (was 13)
⚠️ Partial: 6 (was 8)
❌ Gaps: 2 (was 8)

Full matrix: `docs/architecture/requirements-traceability.md`.

Changes since 2026-12-11:
- ADR-0009 covers TR-board-001, TR-board-003, TR-board-002 (pointer/touch, modes, events) and, with ADR-0008, TR-board-004; its Key Interfaces fix the `showFrame` contract (TR-consequence-replay-001 → 🟡).
- ADR-0008 covers TR-board-004 (constants + build constraints), TR-mistake-detection-002, TR-consequence-replay-002, TR-mastery-002.
- TR-board-002 reworded (owner decision 2026-12-17): keyboard control is deferred to interactive-board Open Question 2, not a current requirement. Registry `revised: 2026-12-17`, same ID.

Partial (6): TR-stockfish-002 (GPL licence Open Decision), TR-mistake-detection-001 (final signatures, arch OQ 5), TR-mistake-detection-003 (≤ 50 ms not stated as a number), TR-lesson-runner-001 (`exercise-result` / `check-graded` payloads TBD), TR-ai-opponent-002 (coached latency split unallocated), TR-mistake-log-001 (export mechanism undecided).

### Coverage Gaps (no ADR exists)
  ❌ TR-home-002: home-navigation.md → Home → screen routing: URL or not, browser Back
     Suggested ADR: "/architecture-decision screen routing and browser Back"
     Domain: UI / Navigation — Layer: Presentation
     Engine Risk: MEDIUM (hash/History routing NOT SOURCEABLE in the engine reference)
  ❌ TR-audio-001: feedback-audio.md → Audio → Web Audio, unlock on `pointerup`/`click`/`keydown`, persisted mute
     Suggested ADR: "/architecture-decision feedback audio"
     Domain: Audio — Layer: Presentation
     Engine Risk: LOW (unlock rules sourced in `current-best-practices.md`; sound sources NOT SOURCEABLE)

No Foundation or Core requirement is uncovered.

### Cross-ADR Conflicts

Resolved since 2026-12-11: Conflict 1 (🔴 cycle ADR-0006 ↔ ADR-0007) and Conflict 2 (tsconfig / `@types/node` mismatch).

Known conflict-prone areas: not assessed from history — `docs/consistency-failures.md` does not exist.

## Conflict 1: ADR-0001 vs ADR-0006 / ADR-0007 / ADR-0008 — `data/` imports (carried over)
Type: Integration
ADR-0001 claims: `layers.test.ts` resolves every relative specifier under `src/` to `<layer>/<module>` and fails on any import that breaks §2; it says nothing about specifiers outside `src/`.
ADR-0006/0007/0008 claim: generated `lessons.generated.ts` and the i18n tables import `data/**/*.json`; ADR-0008 adds `src/app/main.ts` importing `data/tuning/tuning.json`.
Impact: the first code story writes `layers.test.ts`; as specified it either fails on the first generated file or the author invents an exception.
Resolution options:
  1. (Recommended) Amend ADR-0001 §2/§3: imports of `data/**/*.json` are allowed only from `src/app/`, `core/curriculum/generated/` and `foundation/i18n`; any other `data/` import fails the test.
  2. Make the test ignore every specifier that resolves outside `src/` (simpler, weaker).

## Conflict 2: ADR-0001 vs ADR-0009 — nested emit order (new, minor)
Type: Pattern
ADR-0001 claims: nested emits are delivered depth-first; Alternative 3 (queued nested emits) rejected; GDD ordering may rely on depth-first.
ADR-0009 claims: the board shell delivers its own events through a non-reentrant outbox; events from a board command called during the drain are queued after the current ones.
Impact: none on AC 12 (`setGame` with `instant` emits nothing) and the bus itself stays depth-first, but a reader of ADR-0001 alone expects depth-first order for board events.
Resolution options:
  1. (Recommended) Add one line to ADR-0001 §4: an emitter may queue its own events (board outbox, ADR-0009 §3); the bus never reorders.
  2. Leave as is; ADR-0009 documents it.

## Conflict 3: ADR-0002 / ADR-0006 / ADR-0008 vs ADR-0005 — served build for e2e (carried over)
Type: Integration
ADR-0006 §6 and ADR-0008 §5 claim: `test:e2e` calls `build:single` and inherits the gates.
ADR-0002 §6 and ADR-0005 Validation 1–3 claim: engine checks and the crash / two-tab / reload checks run against a served `dist/` (`vite preview`).
Impact: no ADR names the script or Playwright `webServer` that builds and serves `dist/`; the story author must invent it.
Resolution options:
  1. (Recommended) Amend ADR-0002 Key Interfaces: `test:e2e` runs `build` and a preview `webServer`; tag which specs use `dist/` vs `dist-single/`.
  2. Split into `test:e2e` (dist/) and `smoke` (dist-single/) and say so in ADR-0006 §6.

### ADR Dependency Order

Script output (`adr-dep-graph.sh`): 9 ADRs, 20 edges, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`, no `CYCLE`.

Recommended implementation order (topologically sorted):
Foundation (no dependencies):
  1. ADR-0001: Layers, event bus, composition root
  2. ADR-0002: Build, packaging and release
Depends on Foundation:
  3. ADR-0004: chess.js rules wrapper (requires ADR-0001)
  4. ADR-0005: Local storage and identifiers (requires ADR-0001, 0002)
  5. ADR-0003: Stockfish engine (requires ADR-0002, 0004)
Content / data layer:
  6. ADR-0006: Curriculum data (requires ADR-0001, 0002, 0003, 0004)
  7. ADR-0007: i18n (requires ADR-0001, 0002, 0006)
  8. ADR-0008: Tuning data (requires ADR-0001, 0002, 0003, 0005, 0006)
Core feature:
  9. ADR-0009: Board input, rendering, animation (requires ADR-0001, 0004, 0008)

Unresolved dependencies: every edge points at a `Proposed` ADR; none can be safely implemented until its dependencies are Accepted. Accept in the order above.

Notes:
- Session-11 open question (ADR-0006 → ADR-0003 or ADR-0008 for the level table): keep ADR-0003. ADR-0008 already depends on ADR-0006, so an ADR-0006 → ADR-0008 edge would create a cycle; ADR-0003 owns the level table's meaning and ADR-0006 §116 already names its location in `tuning.json`.
- ADR-0001 says it Enables ADR-0002, but ADR-0002 Depends On None. Harmless.

### GDD Revision Flags
None — no HIGH RISK engine finding; all GDD assumptions are consistent with verified engine behaviour. (`feedback-audio.md` AC 3 tests `move-landed` with `motion = instant` → no sound; the board never emits that, so the AC is a defensive test, not a contradiction.)

### Engine Compatibility Issues

Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
ADRs with Engine Compatibility section: 9 / 9

Deprecated API References: none. (ADR-0008 lists Vitest `workspace` / `poolOptions` only as consulted rows.)

Stale Version References: none.

Post-Cutoff API Conflicts: none. ADR-0008 reuses ADR-0006's Vitest 5 `test.projects` and adds `--project` and TS 7 `resolveJsonModule` (both measured 2026-12-11). Open item carried over: Vitest `projects` in `vite.config.ts` vs `vitest.config.ts` (ADR-0006 Verification Required 4).

ADR-0009: Pointer Events, `setPointerCapture`, `touch-action: none`, rAF hidden-tab pause are sourced (`current-best-practices.md`). Seven NOT SOURCEABLE items (`lostpointercapture`/`pointercancel` ordering on tablets, `button` filtering, `prefers-reduced-motion`, scroll during drag, `ResizeObserver` for cancel, iPad Safari long-press, Playwright touch-drag) are routed to device checks before Accepted — correctly kept out of the claimed behaviour.

### Engine Specialist Findings (lead-programmer lens, Web)

1. Confirmed: ADR-0009 requests frames only while `needsFrame`, transform-only updates, one `getBoundingClientRect()` per gesture, all time and frame sources injected; the model is DOM-free and guarded by a token scan. No per-frame work that could be event-driven.
2. Confirmed: ADR-0008 types tuning by assignment, not cast; the validator covers extra keys that `tsc` misses (measured); modules receive only their section; no hard-coded tuning values.
3. Carried over: ADR-0003 does not allocate the coached-mode budget for AC 29 (median ≤ 1000 ms): two serialised depth-14 searches measured 150–800 ms each on desktop give 300–1600 ms before animation. Fix: state `analysis_time_cap_ms` + `play_time_cap_ms` ≤ ~900 ms in ADR-0003 or the ai-opponent story, measure on PC and tablet.
4. Conflict 1 above (`data/` imports) is the one interface a programmer would have to invent in the first code story.

### Architecture Document Coverage

- Every MVP system from `systems-index.md` (#1–#14, #16) is in the layer map; no orphaned architecture.
- Stale sections:
  - Document Status: "Last Updated 2026-12-10", "ADRs Referenced: none".
  - ADR Audit: "0 of 22 covered" — superseded by this review.
  - Required ADRs #1–#5 not marked as written (ADR-0001…0005).
  - Open Questions 1 and 8 (answered by spike + ADR-0002/0003) and 9 (answered by ADR-0009) still listed open.
  - §API Boundaries curriculum: `lessonForTopic(topic, learnerLevel)` vs ADR-0006 `lessonForTopic(topic, learnerLevelOrder) → { lesson, aboveLevel }`.
- Missing data flows: mistake-log export (file download); screen routing / URL / Back.
- API gap: `exercise-result` payload `{ /* TBD */ }` (OQ 5).
- Minor: ADR-0006 line 155 still says `content:index` (covered by its amendment note "read `content:index` as `gen`"); `systems-index.md` lists #3 board as Approved while `interactive-board.md` header says In Review (reopened 2026-12-04 for `select` mode).

---

### Verdict: CONCERNS

All coverage rests on `Proposed` ADRs (0 Accepted); 6 partial rows; 2 gaps, both Presentation layer; three integration amendments. No blocking cross-ADR conflict and no uncovered Foundation or Core requirement. Previous FAIL blockers 1–4 resolved; blocker 5 (accept ADRs in order with validation evidence) is the route out of CONCERNS: `/architecture-decision accept ADR-NNNN`.

### Required ADRs
1. Amend ADR-0001: `data/` import rule + emitter-side queue note (Conflicts 1, 2) — before ADR-0001 is accepted.
2. Amend ADR-0002: e2e script and `webServer` for `dist/` (Conflict 3).
3. Amend ADR-0003 (or ai-opponent story): coached latency split (TR-ai-opponent-002).
4. New: screen routing and browser Back (TR-home-002).
5. New: feedback audio (TR-audio-001).
6. Mistake-log export mechanism (TR-mistake-log-001): amendment or story.
