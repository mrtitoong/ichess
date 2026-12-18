## Architecture Review Report
Date: 2026-12-17 (fourth run of the day; prior: `architecture-review-2026-12-17c.md`)
Mode: full
Workflow: standard
Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
GDDs Reviewed: 15 MVP system GDDs (+ game-concept.md, systems-index.md as context)
ADRs Reviewed: 12 (ADR-0001 … ADR-0012, all `Proposed`)

Reviewed-Content-Hash: docs/architecture/adr-0001-layers-event-bus.md 966d16653f18ca403af6c7479ec6ec3a86a90baa
Reviewed-Content-Hash: docs/architecture/adr-0002-build-packaging-release.md e6b27f9c6ff6990325c82a34bc557922d5149830
Reviewed-Content-Hash: docs/architecture/adr-0003-stockfish-engine.md 9281a84a79c9c3f0ea5e14f71fd93fedc2a08bad
Reviewed-Content-Hash: docs/architecture/adr-0004-chess-rules-wrapper.md d165dc3ac1252ba035ca7a05cbe6aa700163cfb2
Reviewed-Content-Hash: docs/architecture/adr-0005-local-storage.md e84b11cfd8a7ac75a530525f8679597ae4a0ac2a
Reviewed-Content-Hash: docs/architecture/adr-0006-curriculum-data.md 0dd95be0228ab167d1e0913fa967dfc4d509aae6
Reviewed-Content-Hash: docs/architecture/adr-0007-i18n.md b02485c34855db6b871d6cddf177e79ea5ca1681
Reviewed-Content-Hash: docs/architecture/adr-0008-tuning-data.md e98fecd5080c9564a3cc04db26cda881e00b9303
Reviewed-Content-Hash: docs/architecture/adr-0009-board-input-animation.md 30cd6f75d2aa609d81043435b8ba7724d6ffcc66
Reviewed-Content-Hash: docs/architecture/adr-0010-feedback-audio.md 4d8f34da96728b9ffbff1849ff15ab6215096884
Reviewed-Content-Hash: docs/architecture/adr-0011-screen-routing-back.md b0714bc4c49657892f47502e6de18f0c12f39024
Reviewed-Content-Hash: docs/architecture/adr-0012-mistake-log-export.md be6a6531d16dfc3a38b49f4f4188a5255681118b
Reviewed-Content-Hash: design/gdd/ai-opponent.md e1b80ae24f03af0e0336f050b4fc1c80560d4ecb
Reviewed-Content-Hash: design/gdd/chess-rules.md 5ebad5a20e6e884c93682f884231ee9d47527089
Reviewed-Content-Hash: design/gdd/consequence-replay.md b4b8f62f770fccf752220d860457e5b10ebf30c6
Reviewed-Content-Hash: design/gdd/curriculum.md 8d39aa23f89d4eca2eeb27843d9de7f2fde5f98e
Reviewed-Content-Hash: design/gdd/feedback-audio.md 31117042c5b069a6cb519e758117f9fa8179dd90
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-08.md cffde0a4c5dc78f0063ce9cdac426563ffaade2e
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-09.md d282a07c0ea50c244da8d6e5be44c3e19c479410
Reviewed-Content-Hash: design/gdd/gdd-cross-review-2026-12-10.md f7bdf450d680b9bb995e8eaff7842639e28af1d4
Reviewed-Content-Hash: design/gdd/home-navigation.md 49d21838733aa8b0271046c40d6a73d6a7d22deb
Reviewed-Content-Hash: design/gdd/i18n.md 03363d9894c08e8297e2844f2895f84e3e49d8a2
Reviewed-Content-Hash: design/gdd/interactive-board.md 86f8c65bfab2fabf7cd7eaa037c067f4d27ecc7d
Reviewed-Content-Hash: design/gdd/lesson-runner.md f5c6a905da745d495d448bf387fe90ae9fea81eb
Reviewed-Content-Hash: design/gdd/local-storage.md 1ec4816caa10a4a564c2eb605caf58911be95faa
Reviewed-Content-Hash: design/gdd/mastery-check.md e0ce5f933c842ad426e15a75d263d152fa50220a
Reviewed-Content-Hash: design/gdd/mistake-detection.md 8724abf781d921b22f9b5b0ee084d54e7f6ffaff
Reviewed-Content-Hash: design/gdd/mistake-log.md d834650dea963c4abbfd809aaf068917b6ada794
Reviewed-Content-Hash: design/gdd/post-game-analysis.md 497793e9822af297567c284c54d1c55b0a341593
Reviewed-Content-Hash: design/gdd/stockfish-integration.md f1406986a378aa8a2f5cc0e3080b4fcc62fc3e79
Reviewed-Content-Hash: design/gdd/systems-index.md ec4fd4a14102415b50c1543953269ebfcbbccf00
Reviewed-Content-Hash: docs/architecture/tr-registry.yaml 8b22649f4607ca0be111d33bb85ae3e87f399306
Reviewed-Content-Hash: docs/architecture/architecture.md e0146dfbe8dd1ea55e14897954da90c5608cddee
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

Not stamped: `docs/engine-reference/web/modules/*.md` (matched no file — the web engine reference is flat by design; no document class was skipped), `docs/consistency-failures.md` (does not exist).

---

### Freshness

Receipt check against `architecture-review-2026-12-17c.md`: ADR-0011 CHANGED (Decision 3 spike amendment), ADR-0012 NEW, `architecture.md` CHANGED, `design/gdd/mistake-log.md` CHANGED (one Edge Case reworded: a blocked download cannot be detected, ADR-0012). `UNRESOLVED: docs/engine-reference/web/modules/*.md` disqualified standing on the prior report; a NEW ADR and a changed `architecture.md` also warrant a full run. The mistake-log change is wording only, so the requirement baseline is the registry's 29 active entries: no new TR-IDs, no rewording, no deprecation.

### Traceability Summary
Total requirements: 29
✅ Covered (Accepted): 0
🟡 Covered (Proposed): 25
⚠️ Partial: 4
❌ Gaps: 0

Full matrix: `docs/architecture/requirements-traceability.md` (rows unchanged by this run). Changed since 17c: TR-mistake-log-001 ⚠️ → 🟡 (ADR-0012 export part; records and metric via ADR-0005, ADR-0008 and the GDD).
Partial (4): TR-stockfish-002 (GPL licence Open Decision), TR-mistake-detection-001 (final signatures, arch OQ 5), TR-mistake-detection-003 (≤ 50 ms not stated as a number), TR-lesson-runner-001 (`exercise-result` / `check-graded` payloads TBD).

### Coverage Gaps (no ADR exists)
None.

### Cross-ADR Conflicts

Known conflict-prone areas: not assessed from history — `docs/consistency-failures.md` does not exist.

## Conflict 1 (carried from 17c, open): ADR-0011 (internal) and ADR-0011 vs ADR-0004 — `history.` grep pattern
Type: Integration / Pattern (minor)
ADR-0011 claims: the boundary test fails on `history.` anywhere in `src/` except `src/app/history-port.ts` (Validation, line 249); Implementation Guidelines (line 155) forbid `history.*`.
ADR-0011 also claims: `createScreenRouter(deps: { history: HistoryPort; … })` (Key Interfaces, line 150), so the router's code is `deps.history.push()`.
ADR-0004 claims (§5): the wrapper keeps its own learner-move history in `free-move` mode (`this.history.push(san)`).
Impact: the boundary test fails on correct code, or the implementer invents a different name or pattern. The 2026-12-17 spike amendment did not touch these lines.
Resolution options:
  1. (Recommended) Rename the dependency `historyPort`; the test matches `window.history`, a bare `history.` not preceded by `.` or an identifier character, and the listed call names.
  2. Allow `src/presentation/home/screen-router.ts` in the test — weaker.

## Conflict 2 (new): ADR-0012 vs ADR-0004 — PGN `Result` of resigned games
Type: Integration
ADR-0012 claims (Decision 1): each game's `pgn` = `rules.create(startFen)`, `rules.apply(g, uci)` per move, `rules.pgn(g, headers)`; "Result is set by the wrapper".
ADR-0004 claims (PGN rule, line 87; Key Interfaces line 103): Result comes from the wrapper's own game result; resign, timeout, agreement and claim only enter through `rules.external(g, ev)`. `create(fen?, opts?)` takes `drawMode`.
Impact: a resigned game (mistake-log Edge Cases, "xin thua") is exported with PGN `Result "*"` while the record's `result` says the learner lost; the data file contradicts itself. `drawMode` is not passed (harmless in MVP, all games `auto`; matters from Alpha when `fide` arrives).
Resolution options:
  1. (Recommended) Amend ADR-0012 Decision 1: pass `{ drawMode }` from the record (or `'auto'` explicitly); when the record's `result` came from an external event, call `rules.external(g, ev)` before `pgn`; unit test with a resigned game.
  2. Keep the wrapper's computed Result and document that `pgn` Result may differ from `result` — weaker.

## Conflict 3 (new, minor): ADR-0012 export-boundary grep vs mistake-log `window_games`
Type: Integration / Pattern
ADR-0012 claims (Implementation Guidelines, Validation): `src/feature/mistake-log/` has no `document`, `window`, `navigator`, `Blob`.
ADR-0008 / mistake-log GDD claim: mistake-log reads `deps.tuning.mistakeLog.window_games`.
Impact: a substring grep fails on correct code; a word-boundary grep passes; the ADR does not say which.
Resolution: amend the Validation line to match whole identifiers (`\bwindow\b`, `\bdocument\b`, `\bnavigator\b`, `\bBlob\b`).

### ADR Dependency Order

Script output (`adr-dep-graph.sh`): 12 ADRs, 32 edges, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`, no `CYCLE`.

Recommended implementation order (`ORDER:` as emitted):
Foundation (no dependencies):
  1. ADR-0001: Layers, event bus, composition root
  2. ADR-0002: Build, packaging and release
Depends on Foundation:
  3. ADR-0004: chess.js rules wrapper (requires ADR-0001)
  4. ADR-0005: Local storage and identifiers (requires ADR-0001, 0002)
  5. ADR-0011: Screen routing and browser Back (requires ADR-0001, 0002)
  6. ADR-0003: Stockfish engine (requires ADR-0002, 0004)
Content / data layer:
  7. ADR-0006: Curriculum data (requires ADR-0001, 0002, 0003, 0004)
  8. ADR-0007: i18n (requires ADR-0001, 0002, 0006)
  9. ADR-0008: Tuning data (requires ADR-0001, 0002, 0003, 0005, 0006)
Core feature / presentation:
  10. ADR-0009: Board input, rendering, animation (requires ADR-0001, 0004, 0008)
  11. ADR-0012: Mistake-log data export (requires ADR-0001, 0004, 0005, 0007, 0008, 0011)
  12. ADR-0010: Feedback audio (requires ADR-0001, 0002, 0005, 0009)

Unresolved dependencies: every edge points at a `Proposed` ADR; accept in the order above.
Acceptance gates: ADR-0002 — Playwright 1.64.1 `webServer` array and per-project `baseURL` confirmed by the first e2e story. ADR-0011 spike concluded 2026-12-17 (Chrome desktop; other targets untested by owner decision).

### GDD Revision Flags
None — no HIGH RISK engine finding; all GDD assumptions are consistent with verified engine behaviour.

### Engine Compatibility Issues

Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
ADRs with Engine Compatibility section: 12 / 12
Deprecated API References: none (deprecated-apis.md and breaking-changes.md name no download, Blob or History API).
Stale Version References: none.
Post-Cutoff API Conflicts: none. ADR-0012 uses `Blob`, `URL.createObjectURL`, `<a download>` (MDN Baseline since July 2015); not covered by `docs/engine-reference/web/`, which the ADR records (Knowledge Risk MEDIUM, tablet download behaviour NOT SOURCEABLE).

### Engine Specialist Findings (lead-programmer lens, Web)

1. 17c findings stand (ADR-0010 unlock gestures sourced; ADR-0011 History facts MDN-sourced, spike concluded on Chrome desktop only; coached-latency median unmeasured until the first ai-opponent [Perf] story).
2. New — ADR-0012 export cost: 200 games × ~80 plies ≈ 16 000 `rules.apply` calls (each with the wrapper's draw checks) plus `pgn` and `JSON.stringify`, all synchronous in one tap; the ≤ 1000 ms budget (AC 32) is an unmeasured estimate and tablets are not measured. Alternative that fits: compute `pgn` once at `game-ended` and store it in the record, so export is only `JSON.stringify` (cost: larger records). Decide from the AC 32 perf test.
3. New — Conflicts 2 and 3 are the interfaces a programmer would otherwise invent in ADR-0012.

### Architecture Document Coverage

Every MVP system is in the layer map; no orphaned architecture. ADR-0012 follow-ups applied (mistake-log row, home row `FileSaver`, Required ADR #13). Carried-over stale items:
- Document Status (Last Updated 2026-12-10, "ADRs Referenced: none").
- ADR Audit "0 of 22 covered"; TR-mistake-log-001 still "— GAP" in the audit table (line 413).
- Open Questions 1, 8, 9 answered but still open.
- Audio row `mute()`/`unmute()` vs ADR-0010 interface; EventMap `check-graded: passed` vs `verdict` in mastery-check.md and ADR-0010 §3.
- Home row does not note that the `coach` guard is Home's own (ADR-0011 Decision 5).
GDD sync (pending since ADR-0005 line 218): `mistake-log.md` rule 9 and AC 27 do not list `tabGuard`, which ADR-0005 and ADR-0012 put in the export.

---

### Verdict: CONCERNS

No requirement lacks an ADR and no Foundation or Core requirement is uncovered, but all coverage rests on `Proposed` ADRs, 4 rows are partial, and three minor integration conflicts remain (none blocking). Route out: `/architecture-decision accept ADR-NNNN` in the order above, after the ADR-0002 gate.

### Required ADRs
1. Amend ADR-0012: PGN replay (`drawMode`, `external` for resign; Conflict 2) and grep identifiers (Conflict 3).
2. Amend ADR-0011: dependency name and `history.` pattern (Conflict 1).
3. Refresh `architecture.md` (stale items above); sync `tabGuard` into mistake-log rule 9 / AC 27.
4. Accept ADRs in order: 0001, 0002, 0004, 0005, 0011, 0003, 0006, 0007, 0008, 0009, 0012, 0010.
