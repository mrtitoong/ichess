# Review Log: Trình chạy bài học (lesson-runner)

## Review — 2026-12-08 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 1 | Recommended: 8
Summary: Structure complete (5/5 required sections; Formulas not required, system defines no numeric rule), registry values consistent (5–8 exercises, beginner-2), contracts with Board, Stockfish, Replay, Mastery and Home verified against the sibling GDDs. One blocker: session-wide `orientation` flips the board for a learner whose later exercise has Black to move (curriculum only forces learner-moves-first per exercise). All findings revised in the same session; re-review decides Approved.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rules 3–4, AC 3: `orientation` fixed from exercise 1 for the whole session; fixed to per-exercise (option a). Board mechanism for changing orientation mid-session left as OQ 10 (Board Core Rules 1, 13 set it only at session open)
- [RECOMMENDED] Core Rules 11 / States / AC 18: moment `practice-complete` fires was ambiguous; fixed to "on Tiếp at the last exercise", closing the tab at the last "Đúng" screen is `abandoned`
- [RECOMMENDED] Acceptance Criteria: no AC for `exercise-result` (added 2026-12-08); added AC 25
- [RECOMMENDED] Interactions / Dependencies / Sync list: stale "provisional" notes about Board `select` and Stockfish (already synced); updated
- [RECOMMENDED] Header: Status "In Design", Last Updated 2026-12-04; updated
- [RECOMMENDED] Dependencies: Replay labelled Cứng but degrades to "Chưa đúng"; label clarified
- [RECOMMENDED] Dependencies: dependents table lacked feedback-audio (soft); added
- [RECOMMENDED] Open Questions: `check-graded` arrival timing on the check summary undefined; added OQ 11
- [RECOMMENDED] Core Rules 5: `find-move` last-turn branch where `goal` is unmet unreachable by build; stated explicitly
- [OPEN, other GDDs] feedback-audio.md assumes `practice-complete` within W≈300ms of the last `exercise-result`; never true now. Add to its OQ
- [OPEN, other GDDs] interactive-board.md: orientation change between exercises (OQ 10 here)
Reviewed-Content-Hash: design/gdd/lesson-runner.md 78c71c855873a39d98c56be00f37702cbf981e7c
Reviewed-Content-Hash: design/registry/entities.yaml f739a7553b317935d9f46802679e6d1993860d71
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/interactive-board.md e4db6d79f8ad61da358c17eebf35b821a5281e92
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/stockfish-integration.md bc2de890dcd48e2dba7f11826f2a246a5b6808c6
Reviewed-Content-Hash: design/gdd/mastery-check.md a2c7cb71caedcc49706504f70bf333ec6723631a
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/feedback-audio.md f2d1634ff9d5803c60dc485413f013d0b6c586f7

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 0 | Recommended: 6
Summary: The prior blocker (per-exercise orientation) is closed. Registry values (5–8 practice exercises, beginner-2) match, 0 conflicts; contracts with Board, Stockfish, Replay, Mastery, Home and feedback-audio agree. The orientation mechanism stays open on the Board side (OQ 10) but is not blocking: the runner can open a new board session per exercise. Recommended items 1–5 applied the same day (not re-reviewed); the receipt stamps the pre-edit text that was reviewed.
Prior verdict resolved: Yes (2026-12-08 NEEDS REVISION: blocker closed)
Findings:
- [RECOMMENDED] Interactions: no row for feedback-audio (exercise-result, practice-complete) — fixed
- [RECOMMENDED] Dependencies / OQ 10: per-session board fallback for orientation not stated — fixed
- [RECOMMENDED] Acceptance Criteria: AC 25 out of order — fixed (moved, number unchanged)
- [RECOMMENDED] Dependencies: feedback-audio note said "write into its OQ", already done there — fixed
- [RECOMMENDED] Header: Status and Last Verified stale — fixed
- [RECOMMENDED] OQ 2: FEN validation for intro steps still open in Giáo trình — not changed (Edge Cases cover runtime)
- [ADVISORY at standard] Player Fantasy and Tuning Knobs absent — not changed
Reviewed-Content-Hash: design/gdd/lesson-runner.md 5cc8f353bdb8b3a998e2ee2b6cd47b24614677b9
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/interactive-board.md e4db6d79f8ad61da358c17eebf35b821a5281e92
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/stockfish-integration.md bc2de890dcd48e2dba7f11826f2a246a5b6808c6
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/feedback-audio.md b75a3e7fb6fb406f110ca5aed0207df260916193
Reviewed-Content-Hash: design/gdd/chess-rules.md 6389bba3926eaa33d2035001456c75ae099e82a4
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
