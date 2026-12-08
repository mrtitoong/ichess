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
