# Review Log — feedback-audio (Âm thanh phản hồi, #16)

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: S–M
Specialists: none (lean)
Blocking items: 0 | Recommended: 5
Summary: Design keeps the no-punishment tone, treats audio as an optional layer, and its contracts with the board, runner, mastery check, storage, home and i18n GDDs all match the sibling documents. The session-9 revision (practice-complete fires on Tiếp, not within a W window) removed the only real defect.
Prior verdict resolved: First review
Findings:
- [RECOMMENDED] Detailed Design rule 5: practice-complete always plays feedback.complete, even when every exercise was skipped/unavailable (runner still emits it) — decide whether that case is silent
- [RECOMMENDED] Detailed Design rule 5: "correct after the move sound" has no mechanism; exercise-result can precede a slide's move-landed — state overlap is acceptable or define a deferral
- [RECOMMENDED] Acceptance Criteria 8: add check-graded verdict `ungraded` → silent
- [RECOMMENDED] lesson-runner.md ~line 330: stale note about the W≈300ms assumption ("write into that GDD's OQ") — already resolved; reword as done
- [RECOMMENDED] systems-index row 16: dependency column does not name exercise-result
- [NOTE] ADR for Web Audio / sound source licensing is a critical-ADR candidate at standard workflow

Reviewed-Content-Hash: design/gdd/feedback-audio.md b75a3e7fb6fb406f110ca5aed0207df260916193
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/interactive-board.md e4db6d79f8ad61da358c17eebf35b821a5281e92
Reviewed-Content-Hash: design/gdd/lesson-runner.md 5cc8f353bdb8b3a998e2ee2b6cd47b24614677b9
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
Reviewed-Content-Hash: design/gdd/local-storage.md 412f5050b5c66e341d9442f6ec69b9ab52cab7ec
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/i18n.md eb06c5af212e9351120e3eae61866a455273bb4d
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
