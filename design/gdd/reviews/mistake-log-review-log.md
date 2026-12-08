# Review Log — Nhật ký lỗi & đo kiểm chứng (`design/gdd/mistake-log.md`)

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 4
Summary: First review. Structure complete (6/6 required at standard incl. Formulas F1–F4 with variables, ranges, examples; Player Fantasy and Tuning Knobs advisory, absent — constants table carries safe ranges). Registry values match (window_games 5, continue_pct 30, pivot_pct 1, min_learners 5; 0 conflicts). Metric inputs exist (gameId in ai-opponent, learnedTimestamps in mastery-check rule 11, storage API); the main gap is on post-game-analysis's side (engagement events never emitted).
Prior verdict resolved: First review
Findings:
- [RECOMMENDED] Core Rule 6: lesson-link-opened / replay-opened have no sender — post-game-analysis.md does not emit them and declares no dependency on this system (fix belongs in #10; OQ 11)
- [RECOMMENDED] Core Rule 3 / States: repeat scan-finished transitions contradict ai-opponent Rule 12 (exactly once, no MVP rescan); label defensive or drop
- [RECOMMENDED] Edge Cases / AC 25 / Core Rule 9: "chưa lưu lâu dài" warning location (UI vs export file) inconsistent; persistence-grant result (local-storage rule 9) missing from export field list
- [RECOMMENDED] Formulas / Hằng số: min_learner_moves and max_games not in registry
- [NICE] UI Requirements: stale "Màn hình chính (chưa có GDD)"
- [NICE] Core Rule 9: storage key for deviceId unspecified
- [NICE] UI Requirements: `mistakelog.` i18n prefix still proposed (i18n OQ 6)
Reviewed-Content-Hash: design/gdd/mistake-log.md 47bbb0eeddcff18522d65ded9695996b095a8274
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/ai-opponent.md ae09ceedf2351773d6699b995877534ab665f93d
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/i18n.md eb06c5af212e9351120e3eae61866a455273bb4d
Reviewed-Content-Hash: design/gdd/local-storage.md 412f5050b5c66e341d9442f6ec69b9ab52cab7ec
