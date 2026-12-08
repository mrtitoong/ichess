# Review Log — Đấu với AI (`design/gdd/ai-opponent.md`)

## Review — 2026-12-08 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 1 | Recommended: 7
Summary: First review. Structure complete (6/6 required at standard incl. Formulas F1/F2; Player Fantasy and Tuning Knobs advisory, absent). Registry values match (bot_min_think_ms 800, analysis_time_cap_ms 1500, play_time_cap_ms 1500; 0 conflicts). One caller-blocking gap: mistake-log.md needs a gameId in game-ended and scan-finished, which this GDD did not define. The rest are consistency edits. Stop rule (consequence-replay only) not applied; verdict would be the same under it.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rule 11 / AC 20: no gameId in game-ended record or scan-finished; mistake-log.md Core Rule 1 dedupes by it
- [RECOMMENDED] Header: Status "In Design" vs index "Designed"; Quick reference line duplicated
- [RECOMMENDED] Interactions / Dependencies: "(chưa có GDD)" labels and temp-assumption note stale (post-game-analysis, mistake-log exist); OQ 2, 4 answerable
- [RECOMMENDED] Core Rule 1: preset mode from Home (home-navigation.md rule 5) only in OQ 12, not in rules
- [RECOMMENDED] Core Rule 10: "trừ scanning cần xác nhận" ambiguous; AC 18 is the intent
- [RECOMMENDED] Core Rule 9 / AC 17 vs UI Requirements: resign confirmation tentative (OQ 7)
- [RECOMMENDED] mistake-detection.md Core Rule 10: endGame reasons lack abandoned/aborted, still list "hết giờ" (OQ 5)
- [RECOMMENDED] AC 29: thresholds are estimates (testable; no change needed)

Revision applied in the same session (user chose "Revise now"): gameId added to Core Rule 11 (issued at game creation, unique across app sessions, generation left to architecture), game-ended and scan-finished payloads, Interactions, Dependencies and AC 20; scan-finished once per game; header fixed; labels pointed to post-game-analysis.md and mistake-log.md; preset mode in Core Rule 1 (OQ 12 answered); Core Rule 10 reworded; AC 17 note on confirmation; OQ 2, 4 answered; OQ 13 added (mistake-detection endGame sync). Not yet re-reviewed. systems-index #9 set to In Review.
Note: the target hash below is the content that was reviewed (git HEAD blob, before the revision), so the next freshness check reads CHANGED and runs a full re-review. Other hashes are as of this entry; systems-index.md is after #9 was set to In Review.
Reviewed-Content-Hash: design/gdd/ai-opponent.md 3c1f416c97e355c04745ab8bf36317f4d552775f
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/mistake-detection.md 9169d4fa9ad8e0ece9da51988e48062ab2f1d361
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/gdd/mistake-log.md 47bbb0eeddcff18522d65ded9695996b095a8274
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/stockfish-integration.md bc2de890dcd48e2dba7f11826f2a246a5b6808c6
Reviewed-Content-Hash: design/gdd/systems-index.md 7dbdcf32bbfab5299ea4be030bb26693485987ee

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 6
Summary: The prior blocker (gameId in game-ended / scan-finished) is closed. Registry values (bot_min_think_ms 800, caps 1500) match, 0 conflicts; the five calls into mistake-detection now agree with that doc (endGame reasons, cancelScan). Recommended items 1, 3, 4, 5 applied the same day to this GDD only (not re-reviewed); items 2 and 6 touch other GDDs and are left open. The receipt stamps the pre-edit text that was reviewed.
Prior verdict resolved: Yes (2026-12-08 NEEDS REVISION: blocker closed)
Findings:
- [RECOMMENDED] OQ 5, 13 / Core Rule 11: closed by mistake-detection.md revision; cancelScan() named — fixed
- [RECOMMENDED] Core Rule 7(d) vs mistake-detection Edge Cases (Vòng đời) / AC 38: both takeBack and beginTurn appear to start the new pre-analysis — OPEN, recorded as OQ 14; needs a decision in both docs
- [RECOMMENDED] Edge Cases, Dùng chung hàng đợi: stale "giả định tạm" about Phân tích sau ván scanning — fixed
- [RECOMMENDED] Cross-References / Dependencies / Interactions: missing post-game-analysis, mistake-log, home-navigation, feedback-audio, local-storage rows — fixed
- [RECOMMENDED] Header: Status and Last Verified stale — fixed
- [RECOMMENDED] Sync owed to stockfish-integration OQ 9, consequence-replay OQ 4/8/14, mistake-detection OQ 6 — OPEN, not verified closed in the owner docs
- [ADVISORY at standard] Player Fantasy and Tuning Knobs absent — not changed
Reviewed-Content-Hash: design/gdd/ai-opponent.md ae09ceedf2351773d6699b995877534ab665f93d
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/mistake-detection.md 726028c8daf7bfed1975386b0f520aaba01c2187
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/gdd/mistake-log.md 47bbb0eeddcff18522d65ded9695996b095a8274
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/stockfish-integration.md bc2de890dcd48e2dba7f11826f2a246a5b6808c6
Reviewed-Content-Hash: design/gdd/feedback-audio.md b75a3e7fb6fb406f110ca5aed0207df260916193
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
