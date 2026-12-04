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
