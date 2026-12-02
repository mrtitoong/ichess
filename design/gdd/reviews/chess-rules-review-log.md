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
