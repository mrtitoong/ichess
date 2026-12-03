# Review Log — Phát hiện chủ đề lỗi (mistake-detection)

## Review — 2026-12-03 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 2 | Recommended: 9
Summary: Coherent, conservative design (two-condition gate, rule-only mate detector, hidden `unclassified`); formulas, constants and registry values agree with sibling GDDs. Two contract gaps blocked: a shared Stockfish owner lets live checks cancel a running scan, and Core Rule 10.1 contradicted the one-legal-move edge case/AC 22. Revisions for both plus the recommended items were applied the same day (not yet re-reviewed); receipt below stamps the pre-revision text that was reviewed.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Core Rules 2 / Edge Cases: single owner `mistake-detection` lets a live check cancel a post-game scan (Stockfish Core Rule 8) — fixed: owners split into `:live` / `:scan`, AC 32 added
- [BLOCKING] Core Rule 10.1 vs Edge Cases/AC 22: pre-analysis sent even when only one legal move — fixed: gated on legal-move count > 1
- [RECOMMENDED] F1: `m` used for both move and mate distance — fixed: `n_mate`
- [RECOMMENDED] Edge Cases/AC 21: `verdict_min_depth` applied to which analysis unspecified — fixed: both
- [RECOMMENDED] AC 29: determinism claim breaks under time-capped searches — fixed: scoped to non-truncated + Unit variant
- [RECOMMENDED] Game Feel/AC: ≤500 ms latency untested, shared FIFO with bot — fixed: note + AC 34
- [RECOMMENDED] F2: mate scores make a hung piece unflagged while rationale claims otherwise — fixed: documented exception + AC 33
- [RECOMMENDED] Core Rule 8: null fields undefined — fixed
- [RECOMMENDED] States: no game-end/take-back transitions — fixed
- [RECOMMENDED] AC 28: 15 clean positions is a regression guard, not statistical evidence — fixed (wording)
- [RECOMMENDED] Core Rule 1: learner color implicit — fixed
- Follow-up (not done): stockfish-integration.md Interactions row still names the single owner `mistake-detection`
Reviewed-Content-Hash: design/gdd/mistake-detection.md 8b240a8e2cbb2f002b8b04f11638056127572dc7
Reviewed-Content-Hash: design/registry/entities.yaml c8e6fa5e823cfd761847092ee30eecb461c35e8a
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md 46c01780677f26646e4a40387cabbe61e5396dc9
Reviewed-Content-Hash: design/gdd/stockfish-integration.md d6f8329c831c6098317899f0f9018f260e011b28
Reviewed-Content-Hash: design/gdd/curriculum.md b6ab39c38995668b3877aac865e23caafa37ed59
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
