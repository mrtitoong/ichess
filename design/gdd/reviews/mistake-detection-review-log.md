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

## Review — 2026-12-07 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 1 | Recommended: 6
Summary: Both blockers and the recommended items from the 2026-12-03 review are closed (owner split `:live`/`:scan` also now in stockfish-integration.md; registry values and sibling GDDs agree, 0 conflicts). One contract gap blocked: the scan/live call contract that Đấu với AI (#9), Phân tích sau ván (#10) and Nhật ký lỗi (#12) must call was only implied. All items were revised the same day (not yet re-reviewed); receipt below stamps the pre-revision text that was reviewed.
Prior verdict resolved: Yes (2026-12-03 NEEDS REVISION: both blockers closed)
Findings:
- [BLOCKING] Core Rule 12 / Interactions: `scanGame` input undefined (start FEN, moves, learner, result); reuse of live `unassessed` results unspecified; live entry points only in prose — fixed: `scanGame({startFen, moves, learner, result})`, `unassessed` retried in scan, `beginTurn`/`submitMove`/`endGame`/`takeBack`, AC 35–39, OQ 10
- [RECOMMENDED] States and Transitions: "from any state" game-end row dropped the result for the learner's own mating/drawing move — fixed: explicit exception, AC 37
- [RECOMMENDED] F5: 2-ply `gain_b` window can overstate gain (check, then recapture at ply 4) — accepted for MVP: known limit in Core Rule 4, decoy positions in AC 28, OQ 8
- [RECOMMENDED] AC 28: real Stockfish under the 1500 ms cap can flake the zero-false-positive guard — fixed: fixed depth 14, no time cap
- [RECOMMENDED] Acceptance Criteria: no AC for resign/timeout cancel, take-back, scan progress/unassessed count, i18n keys, highlight data, `invalid-fen` — fixed: AC 36–41
- [RECOMMENDED] Core Rule 7: data file (mapping + 4 constants) had no location — fixed: single file named, path/format deferred to architecture (OQ 9)
- [RECOMMENDED] AC 28: pattern and gate can match for unrelated causes — fixed: "loss from another cause" decoy positions added
- [NICE] AC numbering 32–34 sat before 28–31 — fixed: reordered, numbers unchanged
- [ADVISORY at standard] Player Fantasy and Tuning Knobs sections absent — not changed
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/registry/entities.yaml d6389a64b2a175c2c0a4b98e35460c8064fa999d
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md 6389bba3926eaa33d2035001456c75ae099e82a4
Reviewed-Content-Hash: design/gdd/stockfish-integration.md bc2de890dcd48e2dba7f11826f2a246a5b6808c6
Reviewed-Content-Hash: design/gdd/curriculum.md 30f3def323f9c28c890aea8fcd32d7f0f84d4ce1
Reviewed-Content-Hash: design/gdd/consequence-replay.md 5b976fee04b95910fa8c50228c8609d8ecd80cfc
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
