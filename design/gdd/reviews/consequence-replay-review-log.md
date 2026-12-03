# Review Log — Xem hậu quả & tua lại (`design/gdd/consequence-replay.md`)

## Review — 2026-12-03 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 4 | Recommended: 7
Summary: Structurally complete (6/6 required sections) and internally precise, with test positions run on chess.js. Four blockers found and fixed in the same session after the user's decisions: no source for the real-play guard, a replay_max_plies range that contradicted the build gate, a Pillar 4 contradiction for the missed-opportunity replay, and state-machine/control gaps. Recommended items remain open.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rules 1–2 / AC 2: real-play guard had no input → fixed: required `gameMode` field, fail-closed (user decision)
- [BLOCKING] F3 / Hằng số: `replay_max_plies` range 3–8 contradicted the build gate (max 5 at defaults) → fixed: coupled ceiling stated, AC 38 extended
- [BLOCKING] Summary, Overview, Core Rules 3: missed-opportunity replay plays the answer vs Pillar 4 → fixed: claim amended to "no answer in the question/habit, answer shown only after the learner moves" (user decision); Open Question 14
- [BLOCKING] States and Transitions / Core Rules 5: no early exit, replay-in-finished undefined → fixed: Tiếp tục/close from any state, Thử lại only from finished, pause rules and start_pause_ms rule, AC 46–47
- [RECOMMENDED] Core Rules 1: list which exercise types may open an `exercise` session (find-move clear; play-to-goal, free-move partial)
- [RECOMMENDED] Core Rules 1 / Interactions: `post-game` needs PVs; result persistence is open (mistake-detection OQ 7), add as Open Question
- [RECOMMENDED] Acceptance Criteria: no ACs for "Nước k/n", text+icon labels, keyboard/touch operability, 300 ms waiting indicator
- [RECOMMENDED] AC 43–44: AC 44 needs a rubric; AC 43 blocked until Bàn cờ defines role shapes
- [RECOMMENDED] Core Rules 10 / F1: author `refutation` legality has no build check (illegal first move silently becomes nothing-to-show)
- [RECOMMENDED] Registry: add consequence-replay.md to `hang_material_min.referenced_by` or drop the cross-reference
- [RECOMMENDED] Core Rules 6 / AC 21: does the neutral `m` mark persist on frames after the first
Note: the target document's hash is deliberately NOT stamped. It was revised after this review, so the next check must read it as changed and run a full re-review.
Reviewed-Content-Hash: design/registry/entities.yaml 552a732bd9eb6ed68ed492c2802dbf07883b7048
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/curriculum.md b6ab39c38995668b3877aac865e23caafa37ed59
Reviewed-Content-Hash: design/gdd/stockfish-integration.md b05e46f6ef1034555685978288c35a817384848f
Reviewed-Content-Hash: design/gdd/chess-rules.md 80c185ce90f9bbfdfb11b3a75e9e7973bedc745a
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 10ae51b57139ba787ec1b1f86921e018bc803c4f
