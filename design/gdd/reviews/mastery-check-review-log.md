# Review Log: Kiểm tra thành thạo & mở khóa (mastery-check)

## Review — 2026-12-08 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 1 | Recommended: 8
Summary: Structure complete (5/5 required sections plus Formulas, which the system needs for pass_pct). Registry values consistent (CHECK_MIN 3, max 5); verdict and required_correct arithmetic re-checked at the boundaries. Pure logic is the tightest of the MVP set. The blocker is an interface gap: the check summary buttons demanded here (AC 27-29) have no owner, lesson-runner says the check summary has only a leave button, and home-navigation receives no such requests. Resolved by dropping the three buttons (option B); next step is chosen on Home. All findings revised in the same session; re-review decides Approved.
Prior verdict resolved: First review
Findings:
- [BLOCKING] UI Requirements 1, AC 27-29: three buttons on the check summary (Học bài tiếp / Luyện lại / Làm lại bài kiểm tra) had no owner and contradicted lesson-runner UI Requirements; removed, summary = message + leave button, next step chosen on Home (OQ 9 keeps the shorter-loop idea for /ux-design)
- [RECOMMENDED] Core Rule 12: still "provisional" contract; now states schema version 1, no upgrade steps yet, put/loadAll per local-storage rules 3 and 6
- [RECOMMENDED] Edge Cases, Storage: namespace read-only (newer-version) case missing; added (run in memory, never put, no retry, warning belongs to Home)
- [RECOMMENDED] Formulas / registry: pass_pct not registered and scope unclear; made global and registered (value 80)
- [RECOMMENDED] Dependencies: feedback-audio missing from dependents/interactions; added (soft)
- [RECOMMENDED] Interactions: two rows still said "(chưa có GDD)" for post-game-analysis and mistake-log; Phase 5 sync list stale; both updated
- [RECOMMENDED] Core Rule 11 / Edge Cases: replacedBy carry-over was ambiguous between stored and derived; stated as derived at read time, earlier timestamp wins
- [RECOMMENDED] AC 26: "skip all exercises" did not match runner (Skip button appears only after a wrong try; practice-complete fires on Tiếp at the last exercise); reworded
- [RECOMMENDED] Game Feel / lesson-runner OQ 11: check-graded is synchronous, so check summary does not wait for the verdict; recorded and OQ 11 closed in lesson-runner
- [NOTE] Header Last Updated was 2026-12-07; updated

Reviewed-Content-Hash: design/gdd/mastery-check.md a2c7cb71caedcc49706504f70bf333ec6723631a
Reviewed-Content-Hash: design/registry/entities.yaml f739a7553b317935d9f46802679e6d1993860d71
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/local-storage.md 412f5050b5c66e341d9442f6ec69b9ab52cab7ec
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/gdd/mistake-log.md 47bbb0eeddcff18522d65ded9695996b095a8274
Reviewed-Content-Hash: design/gdd/feedback-audio.md f2d1634ff9d5803c60dc485413f013d0b6c586f7

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 0 | Recommended: 5
Summary: The prior blocker (check summary buttons with no owner) is closed; the summary is now message + leave button, consistent with lesson-runner. Registry values (pass_pct 80, CHECK_MIN 3, check exercises 3–5) match with 0 conflicts and the verdict / required_correct boundaries re-check. Recommended items 1–5 applied the same day (not re-reviewed); the receipt stamps the pre-edit text that was reviewed.
Prior verdict resolved: Yes (2026-12-08 NEEDS REVISION: blocker closed)
Findings:
- [RECOMMENDED] Cross-References: only 4 rows, missing local-storage, home-navigation, post-game-analysis, mistake-log, feedback-audio — fixed
- [RECOMMENDED] Core Rule 5: unlockedLessonId "mở lần đầu" ambiguous — fixed: next lesson that was locked before and open after, else empty
- [RECOMMENDED] Acceptance Criteria: no AC for the read-only (newer-version) namespace — fixed: AC 26b added
- [RECOMMENDED] Header: Status and Last Verified stale — fixed
- [RECOMMENDED] Interactions note: provisional wording for curriculum OQ 12, 13 (still open) and OQ 1 (closed) — fixed
- [ADVISORY at standard] Player Fantasy and Tuning Knobs absent — not changed
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/lesson-runner.md e0637dc9f51cbfe4b4ccf7074a40319ba32d0a7d
Reviewed-Content-Hash: design/gdd/local-storage.md 412f5050b5c66e341d9442f6ec69b9ab52cab7ec
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/post-game-analysis.md f5c5874578fc6b30f5b87549539d42bb347f8dc8
Reviewed-Content-Hash: design/gdd/mistake-log.md 47bbb0eeddcff18522d65ded9695996b095a8274
Reviewed-Content-Hash: design/gdd/feedback-audio.md b75a3e7fb6fb406f110ca5aed0207df260916193
