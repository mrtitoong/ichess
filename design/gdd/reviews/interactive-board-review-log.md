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
