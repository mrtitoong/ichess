## Architecture Review Report
Date: 2026-12-17 (second run of the day; first run: `architecture-review-2026-12-17.md`)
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
Reviewed-Content-Hash: docs/architecture/adr-0011-screen-routing-back.md ca68b1508dd21dea5dc104a1f49378eaf12f07f5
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

Prior report `architecture-review-2026-12-17.md` (full, standard, CONCERNS) did not cover this run: NEW ADR-0010, ADR-0011; CHANGED ADR-0001, ADR-0002, ADR-0003 (amendments for that report's Conflicts 1–3 and TR-ai-opponent-002), architecture.md, feedback-audio.md, lesson-runner.md. The two GDD changes sync ADR-0010 (re-unlock rule; `exercise-result` emitted after the solving move's `move-landed`); no new technical requirements, no new TR-IDs, no reworded registry entries. The `exercise-result` ordering rule is traced under TR-lesson-runner-001.

### Traceability Summary
Total requirements: 29
✅ Covered (Accepted): 0
🟡 Covered (Proposed): 24 (was 21 in the first run; 22 in the index after ADR-0011)
⚠️ Partial: 5 (was 6)
❌ Gaps: 0 (was 2)

Full matrix: `docs/architecture/requirements-traceability.md`.

Changes since the first run:
- TR-home-002 ❌ → 🟡: ADR-0011 (URL never changes; base + one marker entry; restore-first Back; `replace` edge table). Acceptance gated on the back-button spike S1–S5.
- TR-audio-001 ❌ → 🟡: ADR-0010 (decoded Web Audio buffers behind an injected `SoundPlayer`; gestures forwarded for the whole session; `settings/audio`).
- TR-ai-opponent-002 ⚠️ → 🟡: ADR-0003 §9 allocates the coached critical path (post-move `analyse` + `play` through the FIFO), worst case 4550 ms ≤ 4600 ms, levers are data; median NOT SOURCEABLE, measured in AC 29 on PC and tablet.

Partial (5): TR-stockfish-002 (GPL licence Open Decision), TR-mistake-detection-001 (final signatures, arch OQ 5), TR-mistake-detection-003 (≤ 50 ms not stated as a number), TR-lesson-runner-001 (`exercise-result` / `check-graded` payloads TBD; ordering now fixed by ADR-0010 §3), TR-mistake-log-001 (export mechanism undecided).

### Coverage Gaps (no ADR exists)
None.

### Cross-ADR Conflicts

Resolved since the first run: Conflict 1 (`data/` imports — ADR-0001 §2/§3 amended), Conflict 2 (nested emit order — ADR-0001 §4 emitter-side queue note), Conflict 3 (served build for e2e — ADR-0002 Decision 6 and Key Interfaces amended: `served`, `served-subpath`, `boot` Playwright projects).

Known conflict-prone areas: not assessed from history — `docs/consistency-failures.md` does not exist.

## Conflict 1: ADR-0010 vs ADR-0011 — `location.` in `app`
Type: Integration (minor)
ADR-0011 claims: `tests/unit/architecture/history-boundary.test.ts` fails if `pushState`, `replaceState`, `popstate`, `location.` or `history.` appear anywhere in `src/` except `src/app/history-port.ts`.
ADR-0010 claims (Risks, "Boot check and console noise"): if a failed `fetch` under `file://` prints a console error, `app` skips `player.load()` when `location.protocol === 'file:'`.
Impact: the day ADR-0010's fallback is adopted, the boundary test fails, or the author bends one of the two rules.
Resolution options:
  1. (Recommended) Amend ADR-0011 Validation: the boundary test matches navigation only (`history.`, `pushState`, `replaceState`, `popstate`, `location.href =`, `location.hash`, `location.assign`, `location.replace`, `location.reload`); reading `location.protocol` is allowed in `app`.
  2. Add `isFileProtocol(): boolean` to the HistoryPort and have ADR-0010's fallback call it.

## Conflict 2: ADR-0011 vs ADR-0001 §3 — test type-checking (stale statement)
Type: Pattern (minor)
ADR-0011 claims (Risks): "`tsconfig.json` includes only `src`, so unit tests are type-stripped, not type-checked, until `/test-setup` adds a tests config. This ADR's grep test needs `node:fs` types there."
ADR-0001 claims (§3, amended 2026-12-16): one `tsconfig.node.json` (`include: ["tests", "tools", "src"]`, `types: ["vite/client", "node"]`, `@types/node` 24.19.4) is checked by `tsc --noEmit -p tsconfig.node.json` in both `build` and `build:single`.
Impact: a reader of ADR-0011 may add a second tests config or defer type-checking that ADR-0001 already provides. (ADR-0010 line 145 "the project has one `tsconfig` with the DOM lib" is loosely worded the same way, but its point — `src/` is typed with the DOM lib, so globals are not caught by `tsc` — still holds.)
Resolution options:
  1. (Recommended) Rewrite the ADR-0011 Risk line: grep tests are typed by ADR-0001's `tsconfig.node.json` (Node types included); no extra config.

## Conflict 3: ADR-0011 — owner of the `coach` screen's `LeaveGuard` unnamed
Type: Integration (minor; an interface a programmer would invent)
ADR-0011 claims: `requestLeave` is a new method on lesson-runner, ai-opponent, post-game **and the coach screen**; `open(to, guard)` needs a guard for every `OpenScreen`, including `coach`.
architecture.md (Remaining modules): `requestLeave()` is listed for lesson-runner, ai-opponent and post-game; mistake-log (the module behind the coach screen's "Xuất dữ liệu") has none; home-navigation.md defines the `coach` screen content.
Impact: the Home epic's story must decide who builds the coach guard.
Resolution options:
  1. (Recommended) One line in ADR-0011 Decision 5: `coach` is a Home-owned screen; its guard resolves `'left'` at once (no session to close). No architecture.md row change beyond noting it on the home row.
  2. Give mistake-log a `requestLeave()` and list it in architecture.md.

### ADR Dependency Order

Script output (`adr-dep-graph.sh`): 11 ADRs, 26 edges, no `NO_DEPS_SECTION`, no `UNFILLED_DEPS`, no `CYCLE`.

Recommended implementation order (topologically sorted, `ORDER:` as emitted):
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

Unresolved dependencies: every edge points at a `Proposed` ADR; none can be safely implemented until its dependencies are Accepted. Accept in the order above.

Acceptance gates beyond dependency order:
- ADR-0002: (amended 2026-12-17) Playwright 1.64.1 `webServer` array and per-project `baseURL` / `testMatch` are NOT SOURCEABLE; the first e2e story confirms them before Accepted. ADR-0005 Validation 1–3, ADR-0010 and ADR-0011 integration checks run on the `served` / `served-subpath` projects it defines.
- ADR-0011: spike `prototypes/back-button-spike/` S1–S5 on Chrome and Safari/iPadOS; a skipping result amends Decision 3 (Alternative 4) before Accepted.

### GDD Revision Flags
None — no HIGH RISK engine finding; all GDD assumptions are consistent with verified engine behaviour.

### Engine Compatibility Issues

Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
ADRs with Engine Compatibility section: 11 / 11

Deprecated API References: none. `deprecated-apis.md` has no audio or History entries.

Stale Version References: none; ADR-0010 and ADR-0011 name the pinned versions.

Post-Cutoff API Conflicts: none.
- ADR-0002 amendment: Playwright `webServer` array and per-project `baseURL` — correctly marked NOT SOURCEABLE and routed to the first e2e story.
- ADR-0010: no new post-cutoff API (`publicDir`, `BASE_URL` as in ADR-0002).
- ADR-0011: none; the Navigation API (Baseline 2026) is rejected (Alternative 5).

### Engine Specialist Findings (lead-programmer lens, Web)

1. Confirmed (ADR-0010, `current-best-practices.md` lines 27–31): the unlock gestures match the sourced list; mouse `pointerup` and `click` are correctly marked [J]; touch `pointerdown` is excluded. Decode on a `suspended` context, WAV on Safari/iPadOS and `interrupted` state are unverified and listed under Verification Required with a fallback. Pure policy behind an injected `SoundPlayer`, no module-level state, no tuning hard-coded (volume lives in the files by decision).
2. Confirmed with caveat (ADR-0011): History API behaviour comes from MDN, not the engine reference, so every History fact is *unverified* under this lens; the ADR says so and gates acceptance on the spike. No timer (settle window checked lazily against an injected clock), no per-frame work, no global state; the policy is Node-testable over a fake HistoryPort.
3. First run's finding 3 (coached latency) closed differently from its recommendation (ADR-0003 §9): caps stay 1500 ms each, worst case 4550 ms fits AC 29's 4600 ms; the median (≤ 1000 ms) is unmeasured and stays a risk until the first ai-opponent [Perf] story measures it on PC and tablet. Levers are data (`analysis_depth`, level depth), so no code change is expected if it misses.
4. Conflicts 1–3 above are the interfaces a programmer would otherwise have to invent.

### Architecture Document Coverage

- Every MVP system from `systems-index.md` (#1–#14, #16) is in the layer map; no orphaned architecture. Updated since the first run: home and audio rows, Data Flow 5 (`audio.start()`, `router.start()`), Remaining modules `requestLeave`, Required ADRs #9 and #12.
- Stale sections (carried over):
  - Document Status: "Last Updated 2026-12-10", "ADRs Referenced: none", "15 MVP, all Approved" (interactive-board is In Review).
  - ADR Audit: "0 of 22 covered" and most rows "— GAP" — superseded by this review.
  - Required ADRs #1–#5 not marked as written (ADR-0001…0005).
  - Open Questions 1 and 8 (answered by spike + ADR-0002/0003) and 9 (ADR-0009) still listed open.
  - §API Boundaries curriculum: `lessonForTopic(topic, learnerLevel)` vs ADR-0006 `lessonForTopic(topic, learnerLevelOrder) → { lesson, aboveLevel }`.
- New mismatches:
  - Remaining modules, audio row: exposes `mute()`, `unmute()`; ADR-0010 defines `state`, `isMuted`, `setMuted`, `gesture`, `start`, `dispose` and `createMuteControl`.
  - §events `EventMap`: `check-graded: { lessonId; passed: boolean }` vs `verdict` in mastery-check.md (rule text, Interactions) and ADR-0010 §3 (noted there; stories settle it).
- Missing data flow: mistake-log export (file download) — TR-mistake-log-001.
- Minor: `systems-index.md` lists #3 board as Approved while `interactive-board.md` says In Review (reopened 2026-12-04 for `select` mode).

---

### Verdict: CONCERNS

No requirement is without an ADR and no Foundation or Core requirement is uncovered, but all coverage rests on `Proposed` ADRs (0 Accepted), 5 rows are partial, and three minor integration conflicts remain (none blocking). The route out is `/architecture-decision accept ADR-NNNN` in the order above, with validation evidence and the two acceptance gates (Playwright `webServer` confirmation for ADR-0002; back-button spike for ADR-0011).

### Required ADRs
1. Mistake-log export mechanism (TR-mistake-log-001): amendment (ADR-0005 or new) or a story decision.
2. Amend ADR-0011: boundary-test pattern, `tsconfig` Risk line, `coach` guard owner (Conflicts 1–3).
3. Spikes / gates: back-button spike S1–S5 (ADR-0011); Playwright `webServer` confirmation (ADR-0002).
4. Refresh `architecture.md` (stale and mismatched items above).
5. Accept ADRs in order: 0001, 0002, 0004, 0005, 0011, 0003, 0006, 0007, 0008, 0009, 0010.
