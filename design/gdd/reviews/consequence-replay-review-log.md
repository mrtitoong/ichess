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

## Review — 2026-12-04 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 2 | Recommended: 8
Summary: Re-review after the interactive-board GDD was approved. The 4 prior blockers are resolved and registry values match (0 conflicts). Two new blockers came from the board's approved contract: the replay never sent the per-frame lastMove/checkSquare/motion the board needs (and its neutral m mark and backward slide are not possible on the board), and the ply_delay_ms range 400-2000 contradicted the board build gate view_anim_ms <= ply_delay_ms. Both were revised the same day after user decisions; a fresh-session re-review is needed.
Prior verdict resolved: Yes (4/4 blockers); prior recommended items 1-5 (exercise types, post-game persistence, ACs for UI requirements, AC 43/44, refutation build check) still open, 6 (registry) and 7 (neutral m persistence) fixed now
Findings:
- [BLOCKING] Core Rules 4-6 / Interactions / Visual-Audio: no per-frame lastMove, checkSquare, motion; neutral role on m not accepted by board; backward slide impossible -> revised: per-frame payload table, m mark via lastMove (frame 0, no persistence), slide on forward steps, instant for back-step/rewind/skip, new AC 49
- [BLOCKING] F3 / Hằng số: ply_delay_ms safe range 400-2000 vs board gate view_anim_ms (600) <= ply_delay_ms; AC 16 used 400 -> revised: range 600-2000, new build gate, AC 16 uses 600, AC 38 extended
- [RECOMMENDED] Sync: stale "(chưa có GDD)" board references, Cross-References, sync line, OQ 7 -> revised
- [RECOMMENDED] Core Rule 8: who restores the board after a session -> revised: caller reopens play with its own game
- [RECOMMENDED] Core Rules 8/11, States: rejected request while a session is active -> revised, new AC 50
- [RECOMMENDED] Registry: hang_material_min.referenced_by omitted this GDD -> revised
- [RECOMMENDED] Core Rule 1: list which exercise types may open an exercise session (open)
- [RECOMMENDED] Core Rule 1 / Open Questions: post-game needs PVs, result persistence not recorded (open)
- [RECOMMENDED] Core Rule 10 / F1: author refutation legality has no build check (open)
- [RECOMMENDED] Acceptance Criteria: no ACs for "Nước k/n", text+icon labels, keyboard/touch, 300 ms indicator; AC 43 can name board shapes; AC 44 needs a rubric (open)
Note: the target document's hash is deliberately NOT stamped. It was revised after this review, so the next check must read it as changed and run a full re-review.
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/stockfish-integration.md 78661da3082ba161fbc2a8923c020299e6b36a5b
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 5cf8ebe50f184dd124261248b092d4b5e3a25722

## Review — 2026-12-04 (third) — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 2 | Recommended: 8
Summary: Re-review after the board-contract revision. Both prior blockers are resolved and registry values match (0 conflicts). Two new blockers sit at contract edges: the per-frame highlight set was undefined after the frame following the causing move (the board keeps no annotations between frames), and author annotations on refutations had no contract in Curriculum (its refutation shape is turn, move, line). Both were revised the same day after user decisions; a fresh-session re-review is needed.
Prior verdict resolved: Yes (2/2 blockers); prior recommended items: exercise types (fixed), refutation build check (already in Curriculum Core Rules 10 / AC 49, now cited), UI-requirement ACs and AC 44 rubric (fixed), post-game PV persistence (moved to Open Questions 15)
Findings:
- [BLOCKING] Core Rule 6 / ACs 21, 22, 23, 49: highlight set undefined after the frame following the cause move -> revised: highlights persist to the final frame, set is a pure function of frame index, per-kind table
- [BLOCKING] Core Rule 6 / Interactions / AC 23 / OQ 5: author annotations on refutation have no Curriculum contract -> revised: cut from MVP (OQ 16), AC 23 replaced
- [RECOMMENDED] AC 17: contradicted Core Rule 5 for "phát lại", "bỏ qua", Phát -> revised
- [RECOMMENDED] Core Rule 2: request m not cross-checked against result m -> revised, new AC 51
- [RECOMMENDED] Edge Cases / States: hidden tab during preparing -> revised (paused at frame 0), new AC 52
- [RECOMMENDED] States / Core Rule 5: finished sub-state and state-based Thử lại -> revised, new AC 53
- [RECOMMENDED] Acceptance Criteria: no ACs for k/n, labels, keyboard/touch, 300 ms indicator; AC 44 rubric -> revised, new ACs 54-56
- [RECOMMENDED] Core Rule 1: which exercise types open a session -> revised (find-move only)
- [RECOMMENDED] Open Questions: post-game PV persistence -> added as OQ 15 (open)
- [RECOMMENDED] Core Rule 10 / Cross-References: cite Curriculum build check for author lines -> revised
- [NICE] Dependencies: material_balance attributed to Luật cờ row -> moved to Curriculum row; Last Verified date fixed; OQ 17 (board AC for instant + lastMove)
Note: the target document's hash is deliberately NOT stamped. It was revised after this review, so the next check must read it as changed and run a full re-review.
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/stockfish-integration.md 78661da3082ba161fbc2a8923c020299e6b36a5b
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/systems-index.md 5cf8ebe50f184dd124261248b092d4b5e3a25722

## Review — 2026-12-04 (fourth) — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 1 | Recommended: 6
Summary: Full re-review after the third revision. Both prior blockers are resolved and registry values match (0 conflicts across about 60 lines checked). One new blocker: Core Rule 1 had no request schema, so the interface the three callers will be written against was undefined. Revised the same day after user decisions; a fresh-session re-review is needed.
Prior verdict resolved: Yes (2/2 blockers)
Findings:
- [BLOCKING] Core Rules 1-3, 7, 9: request had no schema -> revised: per-source schema table, learner colour derived from fen, missing required field = invalid-request, AC 57
- [RECOMMENDED] Core Rule 5 / UI Requirements 1: control behaviour at both ends undefined -> revised: disabled at ends, AC 58
- [RECOMMENDED] Core Rule 6 / Visual-Audio: missed-opportunity never labels the learner's move -> revised: frame-0 caption replay.caption.your-move, AC 59
- [RECOMMENDED] Game Feel / AC 45 vs Edge Cases: 1600 ms vs 10 000 ms engine load -> revised: precondition "engine loaded"
- [RECOMMENDED] Core Rule 7: two owners for habit names -> revised: Curriculum owns the catalog, AC 60; Curriculum change pending (OQ 18)
- [RECOMMENDED] Core Rule 6: threat highlight on a quiet author reply -> revised: kept and documented, AC 61
- [RECOMMENDED] Open Questions 14 / 15: gameMode is caller-declared; post-game PV storage unowned (open, carried)
- [NICE] Summary wording on post-game; OQ 7 struck-through row; board OQ 17 (open)
Note: the target document's hash is deliberately NOT stamped. It was revised after this review, so the next check must read it as changed and run a full re-review.
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/stockfish-integration.md 78661da3082ba161fbc2a8923c020299e6b36a5b
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 5cf8ebe50f184dd124261248b092d4b5e3a25722

## Review — 2026-12-04 (fifth) — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 2 | Recommended: 6
Summary: Full re-review after the fourth revision (request schema blocker resolved; registry values match, 0 conflicts across 66 lines). Two new blockers at contract edges: the copy was said to be built from fen + history although Luật cờ has no operation taking (FEN + prior moves) and AC 62 forbids re-applying history, with the copy draw mode unspecified; and stockfish-integration.md still said this system sends moves. Revised the same day after user decisions; a fresh-session re-review is needed.
Prior verdict resolved: Yes (1/1 blocker). Note: the GDD status line mentions an earlier review of fen/moves semantics that has no log entry.
Findings:
- [BLOCKING] Core Rules 1, 4, 9 / AC 62 / chess-rules Core Rules 1, 4: copy built from fen+history is undefined and self-contradictory; draw mode unspecified -> revised: history removed from the request, copy created from fen with draw mode auto fixed, OQ 20
- [BLOCKING] Dependencies / stockfish-integration.md Interactions 138, Dependencies 338: still said "kèm moves" -> revised: both lines now "không kèm moves", OQ 19 closed
- [RECOMMENDED] Core Rule 7 / AC 60 / OQ 18: habit catalog assigned to Curriculum which has none; AC 60 blocked -> left open by user decision
- [RECOMMENDED] Core Rule 2: validation order for multi-fault requests undefined -> revised: gameMode first, then schema and pair, then result
- [RECOMMENDED] F1 Output Range: exercise+Stockfish range and author-line lower bound missing -> revised
- [RECOMMENDED] Core Rule 5 / AC 18: "tới khung cuối = T_auto" only true for autoplay -> revised: manual step or skip enters finished immediately
- [RECOMMENDED] AC 38: "ba hằng số" but the build gate has four -> revised
- [RECOMMENDED] Review log: no entry for the review mentioned in the status line -> noted here, not reconstructable
- [NICE] Document is ~98 KB (whole-file read refused by hook); consider moving Acceptance Criteria to its own file -> declined 2026-12-04 (user decision): Acceptance Criteria are ~13% of the file, so the rest stays well over the 40 KB whole-read limit; /create-stories extracts ACs from the GDD's own "Acceptance Criteria" section (md-section.sh), so a pointer would yield stories without ACs; section-by-section reads are the intended workflow (coordination rule 6)
Note: the target document hash is deliberately NOT stamped. It was revised after this review, so the next check must read it as changed and run a full re-review. The stockfish-integration.md hash below is the post-edit hash (two lines changed on 2026-12-04).
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/stockfish-integration.md a07ca19eed5ea61b9a83b0965b649dd864d32708
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 5cf8ebe50f184dd124261248b092d4b5e3a25722

## Review — 2026-12-04 (sixth) — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 3
Summary: Full re-review after the fifth revision, applying the user's stop rule (BLOCKING only if Trình chạy bài học, Đấu với AI or Phân tích sau ván cannot implement against the contract). All three can: per-source request schema, fixed validation order, three end events with reason/shown/themes, rejection leaves a running session intact, caller restores the board. Registry values match (0 conflicts, ~60 lines, 16 names). Non-blocking findings recorded in the GDD as Open Questions 21–22.
Prior verdict resolved: Yes (2/2 blockers: history removed from request with copy from fen + draw mode auto; stockfish-integration.md lines 138 and 338 confirmed "không kèm moves")
Findings:
- [RECOMMENDED] Core Rule 1 / F1: result.mates is not a field name in mistake-detection.md (list unnamed there) -> OQ 21
- [RECOMMENDED] Core Rule 5 / UI Requirements 1: Phát (also pause) disabled during the final ply_delay_ms of autoplay -> OQ 22
- [RECOMMENDED] AC 60: still blocked on OQ 18 (Curriculum habit catalog), not counted as passing
- [NICE] Caller operations (open, cancel) unnamed; left to architecture. AC 44/45/56 thresholds are acknowledged estimates
Note: the target hash below is the post-edit hash. After the verdict, the only edits were the Status line and OQ 21–22 rows, both approved by the user in this session. systems-index.md hash is after #6 was set to Approved.
Reviewed-Content-Hash: design/gdd/consequence-replay.md dd8bad53e7b2ed9a5d19e010538c14771d7cdffd
Reviewed-Content-Hash: design/registry/entities.yaml 9604e314120a0087b9239cac3637f3452d910077
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/stockfish-integration.md a07ca19eed5ea61b9a83b0965b649dd864d32708
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md abb8fc192504dd3f669f0ff1da055f739de3e9d6

## Sync note — 2026-12-04 — status unchanged: APPROVED
Not a review. After the curriculum second review, three user-approved sync edits: Core Rule 7 note now points to curriculum.md Core Rule 6 (habit catalog), AC 60 no longer Blocked, OQ 18 closed. No contract change for callers.
Reviewed-Content-Hash: design/gdd/consequence-replay.md de5e581d322db1ee5ac4aad069400cd1fd9e8731

## Sync note — 2026-12-08 — status unchanged: APPROVED
Not a review. User-approved sync from the i18n GDD (#13): two "i18n (chưa có GDD)" labels now point to i18n.md. No content or contract change.
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
