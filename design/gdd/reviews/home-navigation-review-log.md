# Review Log — Màn hình chính & điều hướng (`design/gdd/home-navigation.md`)

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 3
Summary: First review. Structure complete (5/5 required at standard; Formulas not required, main-button choice is a priority order; Player Fantasy and Tuning Knobs advisory, absent). No registry entries or numeric values. Cross-GDD contracts verified both ways: ai-opponent preset mode (Core Rule 1, OQ 12), lesson-runner events and "Làm bài kiểm tra" (rule 12), mastery-check canPractice/canTakeCheck/nextLesson/checkReady (rules 7–10).
Prior verdict resolved: First review
Findings:
- [RECOMMENDED] Interactions: no input for scan-finished / analysis-ready, yet AC 9 and Edge Cases require recomputing the main button when it arrives
- [RECOMMENDED] Core Rule 1: waits for "kho mở xong", a signal local-storage does not define (local-storage review, Recommended 3)
- [RECOMMENDED] Core Rule 3: check-complete with fail sets lastActivity = lesson → suggests a coached game, while mastery-check asks to re-practise; decide or move to OQ
- [NICE] Core Rule 4 row 3: "và X chưa đạt" redundant with nextLesson()
- [NICE] Dependencies: Âm thanh phản hồi in Interactions but under "Không phụ thuộc"; add a one-line reason
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/ai-opponent.md ae09ceedf2351773d6699b995877534ab665f93d
Reviewed-Content-Hash: design/gdd/lesson-runner.md 5cc8f353bdb8b3a998e2ee2b6cd47b24614677b9
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/gdd/local-storage.md 412f5050b5c66e341d9442f6ec69b9ab52cab7ec
Reviewed-Content-Hash: design/gdd/feedback-audio.md f2d1634ff9d5803c60dc485413f013d0b6c586f7
