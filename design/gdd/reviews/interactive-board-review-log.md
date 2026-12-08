# Review Log: Bàn cờ tương tác (interactive-board)

## Review — 2026-12-04 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 4 | Recommended: 6
Summary: Structure complete (6/6 required sections), registry values consistent, cross-GDD links bidirectional. Blockers were contract and precision gaps, not design flaws: the board's input API, one wrong F2 range, an undefined wrong-drop return slide, and gaps in the input state table. All 4 were revised the same day; re-review needed in a fresh session.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rules 3, 9, 10, 12: no explicit input contract (who applies external moves, how motion slide/instant is decided, where view-mode check marker comes from, backward-step conflict with consequence-replay) → revised: `applyExternalMove`, `showFrame`/`setGame` with caller-declared `motion`, `checkSquare` from caller in `view`
- [BLOCKING] F2: Output Range said d ≥ 6 hits the 400 ms cap; d=6 is 390, only d=7 caps → fixed, AC 18 extended
- [BLOCKING] F2 / Core Rule 7: wrong-drop return slide had no duration (d undefined for off-board or origin drop) and blocked input → new `return_anim_ms` = 150 ms (registry), non-blocking
- [BLOCKING] Core Rule 5 / States: no transition for press-drag from `selected`, tap on non-capturable enemy undefined, F3 not latched → rule list and state rows completed, ACs 38–41 added
- [RECOMMENDED] Edge Cases: `free-move` "hết nước → ended" conflicts with chess-rules rule 12 (no end detection in free-move)
- [RECOMMENDED] F3: claim "a drag to another square always exceeds the threshold" is false; `drag_ratio` range 0.05–0.4 vs build rejecting only ≥ 0.5
- [RECOMMENDED] Core Rules 1, 2: session replacement vs coached-move replay mid-game (suspend/resume, `lastMove` rebuild); "tự rời view" destination unclear
- [RECOMMENDED] Core Rules 9, 10: `move-played` timing vs forced jump in `animating` when caller replies immediately (queue or slide-done signal)
- [RECOMMENDED] Acceptance Criteria: gaps for tap-switch edge cases, no-legal-move piece, resize during drag, bot promotion without picker, `showLegalMoves` mid-session
- [RECOMMENDED] Acceptance Criteria: AC 33 flicker not provable by screenshot; AC 34 has no viewer count/threshold and a stale note; AC 12 mode unspecified
- [SYNC] consequence-replay.md must send `motion`, `lastMove`, `checkSquare` per frame (recorded as OQ13, not yet edited there)
Reviewed-Content-Hash: design/gdd/interactive-board.md 86778da58a364c03bc9ffe630767b9b15ef86de2
Reviewed-Content-Hash: design/registry/entities.yaml 406ca58e64ee050fc72e2f6dc40c61c4840f463b
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md cb1693938c45012b43bba8620a21078a4d83f74c
Reviewed-Content-Hash: design/gdd/curriculum.md d5d913c1138f33e03683acde84ffbba07c30dbe4
Reviewed-Content-Hash: design/gdd/consequence-replay.md f456f4b2a083c67ee48f46ef302a3a4f1df7f0f0
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5

## Review — 2026-12-04 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 3 | Recommended: 6
Summary: Re-review. The 4 prior blockers are resolved and registry values match (0 conflicts). New blockers are contract gaps: caller commands during animating and incomplete ended transitions, an undefined neutral annotation role and layer order, and a free-move ended clause that contradicts approved chess-rules. All 3 were revised the same day (queue applyExternalMove, drop neutral role, no ended in free-move); a fresh-session re-review is still needed.
Prior verdict resolved: Yes (4/4 blockers); 6 prior recommended items still open
Findings:
- [BLOCKING] States and Transitions / Core Rule 10: applyExternalMove or movableSide change during animating undefined; no idle/locked/animating -> ended rows; AC 12, 14 contradicted table -> revised: FIFO queue for external moves, next-state rule, ACs 44-45
- [BLOCKING] Core Rule 11 / Visual-Audio: neutral annotation role had no look and layer order vs last-move tint undefined -> revised: neutral role dropped from annotations, layer order fixed, AC 28 extended
- [BLOCKING] Edge Cases (free-move): "hết nước thì ended" contradicts chess-rules exercise state -> revised: stays ready, AC 46
- [RECOMMENDED] F3: "always exceeds threshold" claim false; drag_ratio range 0.05-0.4 vs build rejecting only >= 0.5
- [RECOMMENDED] Core Rules 1, 2: session replacement mid-game; who owns game after a replay view; lastMove rebuild; "tu roi view" destination
- [RECOMMENDED] Acceptance Criteria: missing resize during drag, showLegalMoves mid-session, no-legal-move piece, bot promotion, free-move; AC 12 mode; AC 33 flicker; AC 34 stale note and no threshold
- [RECOMMENDED] Core Rule 5: "quan di duoc" vs "nhac duoc" vocabulary
- [RECOMMENDED] Core Rule 10: view-mode slide detection of castling, en passant, promotion from FEN diff; invalid FEN in showFrame
- [RECOMMENDED] Sync: consequence-replay.md still says board has no GDD, neutral role row, motion and checkSquare (OQ13); systems-index line 24 lists icon annotations
Reviewed-Content-Hash: design/gdd/interactive-board.md e85b5290211526de335400f36bae24229437fa29
Reviewed-Content-Hash: design/registry/entities.yaml 406ca58e64ee050fc72e2f6dc40c61c4840f463b
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/consequence-replay.md f456f4b2a083c67ee48f46ef302a3a4f1df7f0f0
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5

## Review — 2026-12-04 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 10
Summary: Third-round review in a fresh session of the revised text. The 3 prior blockers (FIFO queue and next-state rule, neutral role and layer order, free-move stays ready) hold and are consistent across Core Rules, States, Edge Cases and ACs. Registry values match (0 conflicts); F1/F2 examples verified. Remaining items are precision and testability gaps plus syncs in other documents. Items 1, 2 and 7 have been open for 2-3 rounds and are cheap to close before the first story.
Prior verdict resolved: Yes (3/3 blockers); prior recommended items 1-6 partly still open (restated below)
Findings:
- [RECOMMENDED] Core Rules 5/6: "quan di duoc" vs "nhac duoc" vocabulary; line 38 vs Rule 6 on a piece with no legal moves; no AC for it
- [RECOMMENDED] F3: claim a drag to another square always exceeds the threshold is false; drag_ratio range 0.05-0.4 vs build gate at >= 0.5; drag_threshold_min_px up to 10 on a 20 px cell reaches half a cell
- [RECOMMENDED] States / Core Rule 14: no defined trigger for ended when the game ends externally (resign, timeout); caller must set movableSide none, or board re-checks result
- [RECOMMENDED] Core Rule 10 / Edge Cases: applyExternalMove during dragging/selected/promoting; commands in the wrong mode; invalid FEN or game; slide-vs-lastMove mismatch detection; en passant and promotion slide from FEN diff (AC 42 covers castling only)
- [RECOMMENDED] Core Rules 1, 2: caller keeps the game object across a view session; lastMove/checkSquare rebuilt from history; destination after leaving view
- [RECOMMENDED] Core Rule 11 layers: faint origin mark on a selected piece missing from layer order
- [RECOMMENDED] Acceptance Criteria: AC 33 flicker not provable by screenshot; AC 34 stale note and no threshold; AC 12 mode; AC 32/45 need a pre-mate fixture (P8); no AC for resize during drag, showLegalMoves mid-session, no-legal-move piece, movableSide both, bot promotion without picker, external end
- [RECOMMENDED] Sync: consequence-replay.md still says board has no GDD (lines 21, 223, 229, 346, 492) and assigns a neutral role (OQ13); systems-index line 24 lists icon annotations
- [RECOMMENDED] Core Rule 6 / Pillar 5: showLegalMoves defaults on; ranked-play owner of the setting undefined (Dau voi AI, Dau online GDDs)
- [RECOMMENDED] States table: dragging/selected/promoting rows say ready after a move; next-state rule can also give locked or ended
Reviewed-Content-Hash: design/gdd/interactive-board.md ea5f0aafc48fda2c6da7e540375d37e0e0a7166b
Reviewed-Content-Hash: design/registry/entities.yaml 406ca58e64ee050fc72e2f6dc40c61c4840f463b
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md df853efe8312938dca05aa56f4df0cfca78a8b9d
Reviewed-Content-Hash: design/gdd/curriculum.md 2d376467faa59e1f239624fb6eb0bdda7238d758
Reviewed-Content-Hash: design/gdd/consequence-replay.md f456f4b2a083c67ee48f46ef302a3a4f1df7f0f0
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 5cf8ebe50f184dd124261248b092d4b5e3a25722

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 9
Summary: Re-review after the select mode (2026-12-04) and move-landed (2026-12-08) additions. Registry values match (0 conflicts); contracts with lesson-runner, ai-opponent, consequence-replay and feedback-audio are implementable as written. Remaining items are bookkeeping and testability gaps; the move-landed ACs are the one worth closing before the first story.
Prior verdict resolved: Yes (APPROVED 2026-12-04; prior recommended items 1, 3, 5, 7, 8, 9 still partly open and restated)
Findings:
- [RECOMMENDED] Interactions/Dependencies/OQ 10: Đấu với AI and Trình chạy bài học GDDs now exist; "chưa có GDD" / "(tạm)" labels stale
- [RECOMMENDED] Acceptance Criteria: no board-side AC for move-landed (drop right after move-played; tap/external at slide end; instant silent; cut slide silent; castling/promotion flags from lastMove on old position)
- [RECOMMENDED] Core Rules 1/2 + States: Rule 1 lists play/view only, Rule 2 titled "two modes" has three; idle row has no selecting target
- [RECOMMENDED] select mode: no layer slot for the selected-square border; invalid setSelection squares undefined; selection across setGame undefined; no AC for orientation b
- [RECOMMENDED] Core Rules 1, 13: orientation change between exercises (new session vs setOrientation) open in runner, no board OQ
- [RECOMMENDED] F3: claim a drag to another square always exceeds the threshold is false (min_px 10 on a 20 px cell; drag starting at a cell edge)
- [RECOMMENDED] States / Core Rule 14: no board trigger for ended on external game end (resign); caller must set movableSide none or board re-asks Luật cờ
- [RECOMMENDED] Acceptance Criteria: AC 34 stale note; AC 33 flicker not provable by screenshot; AC 12 mode; no AC for resize during drag, showLegalMoves mid-session, no-legal-move piece, movableSide both, bot promotion without picker
- [RECOMMENDED] Header: Status/Last Updated say 2026-12-04, last edit 2026-12-08
- [NOTE] Rendering ADR (SVG vs Canvas, pointer events) is a critical-ADR candidate and blocks code for this system
Reviewed-Content-Hash: design/gdd/interactive-board.md e4db6d79f8ad61da358c17eebf35b821a5281e92
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md 6389bba3926eaa33d2035001456c75ae099e82a4
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/lesson-runner.md 5cc8f353bdb8b3a998e2ee2b6cd47b24614677b9
Reviewed-Content-Hash: design/gdd/ai-opponent.md ae09ceedf2351773d6699b995877534ab665f93d
Reviewed-Content-Hash: design/gdd/feedback-audio.md b75a3e7fb6fb406f110ca5aed0207df260916193
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 5e1df1576f089928af5c40e6bfcb66d0e552942c
