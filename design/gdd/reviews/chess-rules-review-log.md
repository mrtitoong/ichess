# Review Log: Luật cờ (chess-rules.md)

## Review — 2026-12-02 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 3 | Recommended: 7
Summary: Strong foundation GDD: every traced acceptance position gives the stated result and the chess.js 1.4.0 gaps are listed honestly. One AC position contradicted the GDD's own FEN rule, and two behaviours (undo after a claimed draw, free-move learner colour) were underspecified. All three blockers were revised in the same session; re-review pending.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Acceptance Criteria: AC 22/26 FEN had a black pawn on h1, contradicting Core Rules 1 and 10 (fixed: pawn on h2, moves a1a5 a5h5 h5h2, run on chess.js 1.4.0)
- [BLOCKING] States/Edge Cases: undo after a claimed draw (threefold, fifty-move in fide) undefined (fixed: refused; fivefold and seventy-five-move undoable; AC 29)
- [BLOCKING] Core Rules 10: free-move learner colour undefined (fixed: FEN active colour; AC 32)
- [RECOMMENDED] Core Rules 8: UCI syntax validation incomplete (fixed: regex rule, AC 30)
- [RECOMMENDED] Edge Cases: en-passant mismatch FEN not checked (fixed: wrapper check; chess.js accepts e6 with no pawn on e5, AC 31)
- [RECOMMENDED] Core Rules 9: PGN from FEN start needs SetUp/FEN headers (fixed, AC 33, verified on 1.4.0)
- [RECOMMENDED] Formulas: draw thresholds scattered (fixed: Constants table, not tuning knobs)
- [RECOMMENDED] Acceptance Criteria: AC 4 FENs not literal (fixed)
- [RECOMMENDED] Core Rules 7: external events in ended/exercise states unspecified (fixed, AC 34)
- [RECOMMENDED] Game Feel: no measured performance budget (open: measure in ADR spike, Open Questions 2)
Reviewed-Content-Hash: design/registry/entities.yaml f698bb84932534c1bf389c5fb46536e8571f55bd
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/curriculum.md ad9dbe6b2b1a9132a0cb6c3911ddef8b6dfa7116
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 77165c1b5b993b3158f80140a1f8f6a85682ebcf

## Review — 2026-12-03 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 2 | Recommended: 8
Summary: Second full review (the 2026-12-03 revision that added AC 35–38 had no log entry; this one covers it). Positions in the ACs trace correctly and were re-run on chess.js 1.4.0. Two spec gaps remained: the free-move en-passant square was never cleared after a learner move (reproduced: the library then lets another pawn capture the learner's own pawn), and rejection reasons had no defined codes. Both were fixed in the same session together with 7 of the 8 recommended items; the verdict stays NEEDS REVISION until a re-review confirms.
Prior verdict resolved: Yes (3 blockers from 2026-12-02 addressed; no new regressions found)
Findings:
- [BLOCKING] Core Rules 11 (free-move): ep square and castling not reset after each learner move; chess.js 1.4.0 offers c2d3 en-passant capturing own pawn d4 (fixed: reset to `-`, AC 39)
- [BLOCKING] Core Rules / ACs: no rejection-code vocabulary, AC 2 and 4 not independently testable (fixed: 21-code table, ACs assert codes)
- [RECOMMENDED] Core Rules 4: copy semantics undefined (fixed: carries history, independent, AC 40)
- [RECOMMENDED] Core Rules 1 / AC 37: chess.js accepts half-move counter `1.5` (fixed: regex `^\d+$`, 7 cases, †)
- [RECOMMENDED] Core Rules 5: order of simultaneous draw reasons undefined (fixed: threefold, fifty-move, fivefold, seventy-five-move; claim names reason, AC 41)
- [RECOMMENDED] Core Rules 6: "repeated position" not defined (fixed: FIDE 9.2 definition; library match left to ADR)
- [RECOMMENDED] Core Rules 9: Stockfish export of an exercise game silent (fixed: export-not-standard, AC 42)
- [RECOMMENDED] AC 16: library isDraw() is true on checkmate at half-move 150 (fixed: † and note)
- [RECOMMENDED] Core Rules 4: PV prefix has no named operation (fixed: callers apply moves on a copy)
- [RECOMMENDED] Review log: 2026-12-03 revision unlogged (fixed: this entry)
- [NICE-TO-HAVE] FEN piece-count sanity check; register draw constants; optional Player Fantasy line (open)
Reviewed-Content-Hash: design/registry/entities.yaml 552a732bd9eb6ed68ed492c2802dbf07883b7048
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/curriculum.md b6ab39c38995668b3877aac865e23caafa37ed59
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
Reviewed-Content-Hash: design/gdd/systems-index.md 10ae51b57139ba787ec1b1f86921e018bc803c4f
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/stockfish-integration.md b05e46f6ef1034555685978288c35a817384848f
Reviewed-Content-Hash: design/gdd/consequence-replay.md de2bbc5b9eba1555beba088ca67ffefd9fe8f7a7
