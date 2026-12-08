# Review Log: Giáo trình & dữ liệu bài học (curriculum.md)

> A lean review on 2026-12-02 is referenced by AC 34–47 but left no log; this is the first logged entry.

## Review — 2026-12-04 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 2 | Recommended: 5
Summary: Structure, lookup rule, exercise types, formulas and registry values hold up (piece values, check 3/5 and the ±39 range match the registry). Two contracts were not closed: AC 39 contradicted the rule that only an explicit publish writes published-ids (and a version bump left the answer hash unguarded until publish), and the shape of `refutations`, which consequence-replay.md consumes as author_line, was undefined and unvalidated. Both were fixed in the same session together with the promotion and stale-text items; a re-review should confirm.
Prior verdict resolved: First review (an earlier unlogged lean review is referenced in AC 34–47)
Findings:
- [BLOCKING] Core Rules 11 / AC 39: AC said build writes the new (version, hash) pair, contradicting "only publish writes" and AC 46; a version bump before publish left later answer edits undetected (fixed: AC 39 rewritten, release build fails when data version differs from published-ids, AC 48)
- [BLOCKING] Core Rules 7 and 10: `refutations` had no shape or build validation although consequence-replay.md plays the line unchecked (fixed: key (turn, move) -> UCI line from the position after the wrong move, find-move only, build fails on empty/illegal/accepted/goal-completing/out-of-range entries, AC 49)
- [RECOMMENDED] Formulas 2: promotion adds +8 to material_balance and silently satisfies material-gain (fixed: promotion counts, authors told to avoid it, AC 50)
- [RECOMMENDED] Header / Dependencies / Interactions: Status "In Design", stale "only mistake-detection has a GDD", Interactions table lacked Bàn cờ (fixed)
- [RECOMMENDED] Tuning Knobs / registry: EX_MIN and EX_MAX (5/8) not registered while CHECK_MIN/MAX are (open)
- [RECOMMENDED] AC 25: playtest threshold of 2 of 3 games against a randomised engine is a weak gate (open, needs the author's threshold)
- [RECOMMENDED] Review history: earlier lean review left no log (fixed: this entry)
- [NICE-TO-HAVE] systems-index row 4 Depends On omits the build-time read of Phát hiện lỗi; optional Player Fantasy line (open)
- [NOTE] consequence-replay.md Open Question on refutation format can now be reduced to the file encoding (ADR); not edited here
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/registry/entities.yaml 406ca58e64ee050fc72e2f6dc40c61c4840f463b
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md bca34ec6e605a5a3540511a0960a42ce208d2102
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/stockfish-integration.md 78661da3082ba161fbc2a8923c020299e6b36a5b
Reviewed-Content-Hash: design/gdd/consequence-replay.md f456f4b2a083c67ee48f46ef302a3a4f1df7f0f0
Reviewed-Content-Hash: design/gdd/interactive-board.md 518159f614166120fb0dcfb3c06db3c13403f1ad

## Review — 2026-12-04 (second) — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 1 | Recommended: 5
Summary: Full re-review (the prior log stamped the post-fix hash, so the fixes had not been reviewed). Both prior blockers are resolved (publish-only writes with release-build gate, AC 39/48; refutations shape and build validation, AC 49). Registry values match (0 conflicts, 27 lines). One new blocker from the now-Approved consequence-replay contract: Giáo trình was named owner of a habit.* catalog it did not have, and Core Rule 9 forced every key into lesson.<id>.*. Revised the same day after the user chose "catalog only"; a fresh-session re-review is needed.
Prior verdict resolved: Yes (2/2 blockers)
Findings:
- [BLOCKING] Core Rules 6, 9, 10 / consequence-replay Core Rule 7, AC 60, OQ 18: no habit catalog, key-format conflict -> revised: catalog habit.<slug> + .desc in Core Rule 6 (MVP: habit.opponent-wants, habit.check-capture-threat), habitHints must reference it, Core Rule 9 exception, build check, AC 51
- [RECOMMENDED] Interactions / Downstream (Xem hậu quả): missing habitHints, habit catalog, material_balance -> revised
- [RECOMMENDED] Core Rule 10 / AC 49: refutation move legality at its turn unchecked -> revised: check added, AC 49 case (f)
- [RECOMMENDED] AC 10: "báo cần Stockfish" stale vs author_line contract -> revised: lookup returns line or empty list
- [RECOMMENDED] Tuning Knobs / registry: EX_MIN, EX_MAX not registered (open, carried)
- [RECOMMENDED] AC 25: 2-of-3 playtest gate weak (open, carried; needs the author's threshold)
- [NICE] Last Verified 2026-11-30 stale; optional Player Fantasy; systems-index row 4 Depends On omits build-time read of Phát hiện lỗi (open)
Note: the target document hash is deliberately NOT stamped (revised after this review). consequence-replay.md hash below is post-sync (OQ 18 closed, AC 60 unblocked, Core Rule 7 note).
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md abb8fc192504dd3f669f0ff1da055f739de3e9d6
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/stockfish-integration.md a07ca19eed5ea61b9a83b0965b649dd864d32708
Reviewed-Content-Hash: design/gdd/consequence-replay.md de5e581d322db1ee5ac4aad069400cd1fd9e8731
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b

## Review — 2026-12-04 (third) — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 1 | Recommended: 4
Summary: Full re-review. The habit-catalog blocker from the second review is resolved (Core Rule 6 catalog, Rule 9 exception, Rule 10 build check, AC 51; keys match consequence-replay). Registry values match (0 conflicts, 27 lines). One new blocker: a refutation keyed (turn, move) does not identify its position once earlier turns branch (several accepted moves, each with its own reply), so the build check and the `author_line` handed to Xem hậu quả could be illegal on the real position. User chose to add `path` to the key. Revised the same day; a fresh-session re-review is needed.
Prior verdict resolved: Yes (1/1 blocker)
Findings:
- [BLOCKING] Core Rules 7 and 10 / AC 10, 49 / consequence-replay author_line: (turn, move) ambiguous after a branch -> revised: key (turn, path, move), path = accepted learner moves of earlier turns; build validates each entry on the one position its path defines
- [RECOMMENDED] AC 28: stale "cần Stockfish" vs lookup-returns-line-or-empty (AC 10) -> revised
- [RECOMMENDED] Header: Last Verified 2026-11-30 stale -> revised
- [RECOMMENDED] Tuning Knobs / registry: EX_MIN, EX_MAX (5/8) not registered -> revised (registry +2)
- [RECOMMENDED] AC 25: 2-of-3 playtest gate weak (open, carried; needs the author's threshold)
- [NICE] Optional Player Fantasy; systems-index row 4 Depends On omits build-time read of Phát hiện lỗi (open)
Note: the target hash below is the reviewed (pre-revision) content; the revision that followed makes the next run a full re-review.
Reviewed-Content-Hash: design/gdd/curriculum.md 53720d57ab4091f3ff9577cee7283d805e6c2c50
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md abb8fc192504dd3f669f0ff1da055f739de3e9d6
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/stockfish-integration.md a07ca19eed5ea61b9a83b0965b649dd864d32708
Reviewed-Content-Hash: design/gdd/consequence-replay.md de5e581d322db1ee5ac4aad069400cd1fd9e8731
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b

## Review — 2026-12-04 (fourth) — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 1 | Recommended: 6
Summary: Full re-review. The `path` blocker from the third review is resolved; registry values match (0 conflicts, 26 lines) and cross-GDD themes, habit keys and role vocabulary agree. One new blocker: for immediate goals, "đã đạt là đạt" (rule 8) contradicts "ends at end of `line`", so an accepted move that meets the goal before the final turn leaves Trình chạy bài học unable to tell whether to end. User chose to revise now; the fix was applied the same day and a fresh-session re-review is needed.
Prior verdict resolved: Yes (1/1 blocker)
Findings:
- [BLOCKING] Core Rules 7, 8, 10 / table "Trường theo dạng": goal met before final turn on an accepted path is ambiguous -> revised: build rejects it (warns on draft), AC 52
- [RECOMMENDED] Core Rule 5 step 3: tie-break by `order` unspecified -> revised, AC 53
- [RECOMMENDED] Core Rule 7: logical shape of `line` (tree, equal depth) only implied -> revised
- [RECOMMENDED] Core Rule 10/11: version lower than recorded not covered -> revised, AC 54
- [RECOMMENDED] AC list: empty "lần ba" heading -> revised (merged)
- [RECOMMENDED] systems-index row 4 Depends On omitted Phát hiện lỗi build-time read -> revised (index #4 now In Review)
- [RECOMMENDED] AC 25: 2-of-3 playtest gate weak (open, carried; needs the author's threshold)
- [NICE] capture-on and en passant; reach `quân?` dual meaning; capture-type(all) vs promotions; level/order immutability of published lessons (Open Question for Kiểm tra thành thạo); optional Player Fantasy
Note: the target doc hash is deliberately omitted — the revision followed the review, so the next run must be a full re-review.
Reviewed-Content-Hash: design/registry/entities.yaml 75e1e72d8df967326dc24e5cdfb98e505fc74132
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 69a9ef5f0866e2e5c42f38a1070bf203585f783f
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/stockfish-integration.md a07ca19eed5ea61b9a83b0965b649dd864d32708
Reviewed-Content-Hash: design/gdd/consequence-replay.md d7dd74cd3beb428bd46d1cdaec43ba6930c56a0f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b

## Review — 2026-12-04 (fifth) — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 5
Summary: Full re-review of the document revised after the fourth review. The early-goal blocker is resolved (rule 10, AC 52) along with the lookup tie-break and the version-never-decreases rule (AC 53, 54). Registry values match (0 conflicts, ~24 lines checked); themes, habit keys, role vocabulary and the `refutations` key agree with the sibling GDDs. Remaining gaps are first-use edge cases and do not block callers; items 1-4 were recorded as Open Questions 11-14.
Prior verdict resolved: Yes (1/1 blocker)
Findings:
- [RECOMMENDED] Core Rules 7, 10: equal-depth `find-move` tree is stated but no build check enforces it -> OQ 11
- [RECOMMENDED] Core Rule 10 / States: `retired` needs `replacedBy` -> published, but a replacement later retired breaks the chain and retired lessons have no transitions -> OQ 12
- [RECOMMENDED] Core Rules 1, 2, 5: lesson `level` is `id` or `order` of the bậc is unstated -> OQ 13
- [RECOMMENDED] Core Rule 7 / table: last-turn reply exception and shortcut-ends-early not stated in rule 7 / "Kết thúc khi" column -> OQ 14
- [RECOMMENDED] AC 25: 2-of-3 playtest gate weak at beginner-1 (open, carried; needs the author's threshold)
- [NICE] optional Player Fantasy; capture-on and en passant; reach `quân?` dual meaning; capture-type(all) vs promotions; level/order immutability (Kiểm tra thành thạo)
Note: the doc hash below includes the Status line and Open Questions 11-14 added at approval.
Reviewed-Content-Hash: design/gdd/curriculum.md 5eb56d286319bf0d256216b496716dcbde088589
Reviewed-Content-Hash: design/registry/entities.yaml 75e1e72d8df967326dc24e5cdfb98e505fc74132
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 9fe102add5c9e711cbd4f73569832700cc634856
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/stockfish-integration.md a07ca19eed5ea61b9a83b0965b649dd864d32708
Reviewed-Content-Hash: design/gdd/consequence-replay.md d7dd74cd3beb428bd46d1cdaec43ba6930c56a0f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b

## Sync note — 2026-12-08 — status unchanged: APPROVED
Not a review. User-approved sync from the i18n GDD (#13): missing-key-at-runtime edge case and AC 33 changed from "show raw key" to i18n.md Core Rule 6 (production: empty string, UI hides text; dev: ⟦key⟧; log once). i18n rows in Interactions, Dependencies, Cross-References now point to i18n.md (no longer provisional). No other contract change.
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
