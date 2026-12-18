## Architecture Review Report
Date: 2026-12-17 (third run of the day; prior: `architecture-review-2026-12-17b.md`)
Mode: full
Workflow: standard
Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
GDDs Reviewed: 15 MVP system GDDs (+ game-concept.md, systems-index.md as context)
ADRs Reviewed: 11 (ADR-0001 … ADR-0011, all `Proposed`)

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
Reviewed-Content-Hash: docs/architecture/adr-0011-screen-routing-back.md d0b64c7e4da8594b3c288f97a9395d4e6d458c7d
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
Reviewed-Content-Hash: design/gdd/mistake-log.md 77afa660a1f790bbb8ca8146c079039055187d98
Reviewed-Content-Hash: design/gdd/post-game-analysis.md 497793e9822af297567c284c54d1c55b0a341593
Reviewed-Content-Hash: design/gdd/stockfish-integration.md f1406986a378aa8a2f5cc0e3080b4fcc62fc3e79
Reviewed-Content-Hash: design/gdd/systems-index.md ec4fd4a14102415b50c1543953269ebfcbbccf00
Reviewed-Content-Hash: docs/architecture/tr-registry.yaml 8b22649f4607ca0be111d33bb85ae3e87f399306
Reviewed-Content-Hash: docs/architecture/architecture.md fb69b74f94c0e8e3714db5465a492b64b0b84d61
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

Receipt check against `architecture-review-2026-12-17b.md`: only ADR-0011 CHANGED (amendment for 17b Conflicts 1–3); every GDD, `tr-registry.yaml`, `architecture.md`, engine reference, `project.yaml` and skill file UNCHANGED. `UNRESOLVED: docs/engine-reference/web/modules/*.md` (no such folder for Web) disqualified standing on the prior report, so the review ran full. GDD content hashes equal those the prior extraction read, so the requirement baseline is the registry's 29 active entries: no new TR-IDs, no rewording, no deprecation.

### Traceability Summary
Total requirements: 29
✅ Covered (Accepted): 0
🟡 Covered (Proposed): 24
⚠️ Partial: 5
❌ Gaps: 0

Unchanged since 17b. Full matrix: `docs/architecture/requirements-traceability.md`.
Partial (5): TR-stockfish-002 (GPL licence Open Decision), TR-mistake-detection-001 (final signatures, arch OQ 5), TR-mistake-detection-003 (≤ 50 ms not stated as a number), TR-lesson-runner-001 (`exercise-result` / `check-graded` payloads TBD), TR-mistake-log-001 (export mechanism undecided).

### Coverage Gaps (no ADR exists)
None.

### Cross-ADR Conflicts

Resolved since 17b (ADR-0011 amended 2026-12-17):
- Conflict 1 (ADR-0010 vs ADR-0011, `location.`): boundary test narrowed to navigation and history calls; a read of `location.protocol` is not flagged (Implementation Guidelines, Validation).
- Conflict 2 (ADR-0011 vs ADR-0001 §3, test type-checking): Risk line now cites `tsconfig.node.json`.
- Conflict 3 (`coach` guard owner): Decision 5 — `coach` is Home-owned; Home's built-in guard resolves `'left'` at once.

Known conflict-prone areas: not assessed from history — `docs/consistency-failures.md` does not exist.

## Conflict 1: ADR-0011 (internal) and ADR-0011 vs ADR-0004 — `history.` grep pattern
Type: Integration / Pattern (minor; an interface a programmer would invent)
ADR-0011 claims: `tests/unit/architecture/history-boundary.test.ts` fails if `history.` appears anywhere in `src/` except `src/app/history-port.ts` (Validation); router files in `src/presentation/home/` must be free of `history` (Implementation Guidelines line 158).
ADR-0011 also claims: `createScreenRouter(deps: { history: HistoryPort; … })` (Key Interfaces) — the router's natural code is `deps.history.push()`, `history.hasMarker()`.
ADR-0004 claims (§5): the rules wrapper keeps its own learner-move history in `free-move` mode — code such as `this.history.push(san)` matches the same pattern.
Impact: the first Home story's boundary test fails on correct code, or the implementer invents a different pattern or dependency name.
Resolution options:
  1. (Recommended) Amend ADR-0011: rename the dependency to `historyPort`; the test matches `window.history`, a bare `history.` not preceded by `.` or an identifier character, and the call names already listed (`pushState`, `replaceState`, `popstate`, `location.href =`, `location.hash`, `location.assign`, `location.replace`, `location.reload`); line 158 reads "no `window.history`".
  2. Keep the name and list `src/presentation/home/screen-router.ts` as an allowed file — weaker: the router could call the browser directly.

### ADR Dependency Order

Script output (`adr-dep-graph.sh`): 11 ADRs, 26 edges, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`, no `CYCLE`. Unchanged since 17b.

Recommended implementation order (`ORDER:` as emitted):
Foundation (no dependencies):
  1. ADR-0001: Layers, event bus, composition root
  2. ADR-0002: Build, packaging and release
Depends on Foundation:
  3. ADR-0004: chess.js rules wrapper (requires ADR-0001)
  4. ADR-0005: Local storage and identifiers (requires ADR-0001, 0002)
  5. ADR-0011: Screen routing and browser Back (requires ADR-0001, 0002) — also gated on the back-button spike S1–S5
  6. ADR-0003: Stockfish engine (requires ADR-0002, 0004)
Content / data layer:
  7. ADR-0006: Curriculum data (requires ADR-0001, 0002, 0003, 0004)
  8. ADR-0007: i18n (requires ADR-0001, 0002, 0006)
  9. ADR-0008: Tuning data (requires ADR-0001, 0002, 0003, 0005, 0006)
Core feature / presentation:
  10. ADR-0009: Board input, rendering, animation (requires ADR-0001, 0004, 0008)
  11. ADR-0010: Feedback audio (requires ADR-0001, 0002, 0005, 0009)

Unresolved dependencies: every edge points at a `Proposed` ADR; accept in the order above.
Acceptance gates: ADR-0002 — Playwright 1.64.1 `webServer` array and per-project `baseURL` confirmed by the first e2e story; ADR-0011 — spike `prototypes/back-button-spike/` S1–S5 on Chrome and Safari/iPadOS.

### GDD Revision Flags
None — no HIGH RISK engine finding; all GDD assumptions are consistent with verified engine behaviour.

### Engine Compatibility Issues

Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
ADRs with Engine Compatibility section: 11 / 11
Deprecated API References: none.
Stale Version References: none.
Post-Cutoff API Conflicts: none. ADR-0011's amendment adds no API (Navigation API still rejected, Alternative 5).

### Engine Specialist Findings (lead-programmer lens, Web)

1. 17b findings 1–3 stand (ADR-0010 unlock gestures confirmed against `current-best-practices.md`; ADR-0011 History facts *unverified* under this lens — MDN-sourced, spike-gated; coached-latency median unmeasured until the first ai-opponent [Perf] story).
2. New: Conflict 1 above is the one interface a programmer would have to invent in the amended ADR-0011.

### Architecture Document Coverage

`architecture.md` unchanged since 17b; every MVP system is in the layer map, no orphaned architecture. Carried-over stale items:
- Document Status (Last Updated 2026-12-10, "ADRs Referenced: none", interactive-board listed Approved while In Review).
- ADR Audit "0 of 22 covered"; Required ADRs #1–#5 not marked written.
- Open Questions 1, 8, 9 answered but still open.
- Audio row `mute()`/`unmute()` vs ADR-0010 interface; EventMap `check-graded: passed` vs `verdict` in mastery-check.md and ADR-0010 §3.
- Missing data flow: mistake-log export (TR-mistake-log-001).
New: home row (line 128) does not note that the `coach` guard is Home's own (ADR-0011 Decision 5, amended).

---

### Verdict: CONCERNS

No requirement lacks an ADR and no Foundation or Core requirement is uncovered, but all coverage rests on `Proposed` ADRs, 5 rows are partial, and one minor integration conflict remains (not blocking). Route out: `/architecture-decision accept ADR-NNNN` in the order above, after the two acceptance gates.

### Required ADRs
1. Amend ADR-0011: `history.` grep pattern and dependency name (Conflict 1).
2. Mistake-log export mechanism (TR-mistake-log-001): amendment (ADR-0005 or new) or a story decision.
3. Spikes / gates: back-button spike S1–S5 (ADR-0011); Playwright `webServer` confirmation (ADR-0002).
4. Refresh `architecture.md` (stale items above, plus the `coach` guard note).
5. Accept ADRs in order: 0001, 0002, 0004, 0005, 0011, 0003, 0006, 0007, 0008, 0009, 0010.
