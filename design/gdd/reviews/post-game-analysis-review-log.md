# Review Log — Phân tích sau ván (`design/gdd/post-game-analysis.md`)

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 0 | Recommended: 6
Summary: First review. Structure complete (5/5 required at standard; Formulas not required, no tunable numbers; Player Fantasy and Tuning Knobs advisory, absent). Registry has no entries for this system; whole-doc search for registry names returned 0 lines. Caller contracts check out against consequence-replay (post-game request), mastery-check (getLessonState, L), curriculum (aboveLevel) and home-navigation (hasAnalysis, rules 4/10). Remaining gaps are consistency edits; gameId handling is the one with real bug risk. Stop rule (consequence-replay only) not applied.
Prior verdict resolved: First review
Findings:
- [RECOMMENDED] Core Rule 1 / Edge Cases: gameId from game-ended and scan-finished unused; match on it and drop mismatched/stale scan-finished
- [RECOMMENDED] Edge Cases / AC 20: "second scan-finished replaces" contradicts ai-opponent Rule 12 (exactly once); drop or label defensive
- [RECOMMENDED] States and Transitions: viewing/replaying → pending on new game-ended (Edge Case) missing from table
- [RECOMMENDED] UI Requirements: `analysis.` i18n prefix still "proposed" in i18n.md OQ 6; reconcile
- [RECOMMENDED] Core Rule 2: result-screen "Xem phân tích" gating while scanning unstated; record as ai-opponent assumption
- [RECOMMENDED] Acceptance Criteria 24–25: name the mistake-detection test fixture position and the topic used
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/ai-opponent.md ae09ceedf2351773d6699b995877534ab665f93d
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/i18n.md eb06c5af212e9351120e3eae61866a455273bb4d
Reviewed-Content-Hash: design/gdd/mistake-detection.md 9169d4fa9ad8e0ece9da51988e48062ab2f1d361
Reviewed-Content-Hash: design/gdd/chess-rules.md 6389bba3926eaa33d2035001456c75ae099e82a4
Reviewed-Content-Hash: design/gdd/lesson-runner.md 5cc8f353bdb8b3a998e2ee2b6cd47b24614677b9

## Note — 2026-12-08 — found during mistake-log review (no new verdict)
- [RECOMMENDED] Core Rules 6–7 / Dependencies: this GDD does not emit `lesson-link-opened` (theme, lessonId) and `replay-opened` (ply, m) with `gameId`, which `mistake-log.md` Core Rule 6 expects; and it states "không phụ thuộc Nhật ký lỗi". OQ 8's click-through metric cannot be measured without them. Missed in the 2026-12-08 review above. Fix: add an emit rule and a soft dependent row for Nhật ký lỗi.

## Review — 2026-12-09 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 0 | Recommended: 3
Summary: Re-review after the 2026-12-08 cross-review sync (D-01 "đã sửa" lines, S-07 Xem phân tích locked while scanning, C-05 gameId matching and engagement events, C-08). No registry terms appear in the document, 0 conflicts. The contracts with ai-opponent (game-ended, scan-finished with gameId), mistake-log (lesson-link-opened, replay-opened), consequence-replay (post-game request, end reasons), home-navigation and mastery-check agree; the 2026-12-08 note about the two engagement events is closed (Core Rule 13, AC 29). Recommended items were applied the same day (wording and one table row, no design change); receipt stamps the pre-edit text that was reviewed.
Prior verdict resolved: Yes (2026-12-08 APPROVED; #10 was set to Needs Revision by the 2026-12-08 cross-review, whose items are now applied; the 2026-12-08 Note on lesson-link-opened / replay-opened is closed)
Findings:
- [RECOMMENDED] Header: Status "In Design", Last Updated 2026-12-07 — fixed
- [RECOMMENDED] Edge Cases / AC 20: a second scan-finished replacing the first was written as normal flow, but ai-opponent emits exactly once and mistake-log replaces only defensively (carried from the 2026-12-08 review) — fixed: labelled defensive
- [RECOMMENDED] States and Transitions: viewing/replaying to pending on a new game-ended was only in Edge Cases (carried from the 2026-12-08 review) — fixed: row added
- [NICE] Core Rules 12 and 13 sit after rule 11 so rule 9 points forward mid-sentence — not changed
- [NICE] AC 24 and 25 do not name the mistake-detection fixture position — not changed
- [ADVISORY at standard] Player Fantasy and Tuning Knobs sections absent (Overview carries the fantasy; no tunable numbers) — not changed
Reviewed-Content-Hash: design/gdd/post-game-analysis.md 5f0e673d7a7dc6022bef1b6cc7cb49b4456f47e9
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/ai-opponent.md c160c88fe5939fa5476642cf69d9c2535b58e833
Reviewed-Content-Hash: design/gdd/home-navigation.md cb31221528e9f7e0fd8ec0a7d9c9d96cdc2201c0
Reviewed-Content-Hash: design/gdd/consequence-replay.md b4b8f62f770fccf752220d860457e5b10ebf30c6
Reviewed-Content-Hash: design/gdd/mastery-check.md 7cdf1debe16a310a68c401b1c81e447aebc8f22c
Reviewed-Content-Hash: design/gdd/curriculum.md 7e6e43d6702263953db282ff21069e81d2f20992
Reviewed-Content-Hash: design/gdd/i18n.md de8047aa61639c8839839cf2c0fe540b125e0d97
Reviewed-Content-Hash: design/gdd/mistake-detection.md 5ec58669d748f6b54534b8296bace9b135a43c61
Reviewed-Content-Hash: design/gdd/mistake-log.md d90ff1353d4cec92037186f8bffde51984c0b366
Reviewed-Content-Hash: design/gdd/chess-rules.md b42756e6e09d8c1f1f26c70be6ede791090b615c
Reviewed-Content-Hash: design/gdd/lesson-runner.md 20bd2a4f31820b9e2329abf997ee64e45180aff1
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
