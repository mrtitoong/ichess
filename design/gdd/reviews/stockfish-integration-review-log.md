# Review Log — Tích hợp Stockfish (stockfish-integration)

## Review — 2026-12-04 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 3 | Recommended: 7
Summary: Thorough, data-driven design (DI rng, never re-search on `play`, registry levels match exactly, dependents bidirectional). Three specification gaps block: crash/restart contradicts the pending-request rule, score perspective for a Black bot is ambiguous in F2, and `play` with truncated/null results is undefined. GPL-3.0 licensing is flagged for an owner decision before more systems depend on bundled Stockfish.
Prior verdict resolved: First review
Note: all 3 blocking + recommended 1-7 revised 2026-12-04 (not yet re-reviewed); receipt below stamps the pre-revision text.
Findings:
- [BLOCKING] States / Edge Cases / AC 3: crash goes searching→failed (which fails all pending) but Edge Case and AC 3 keep pending requests through restart; "phiên" undefined; load-timeout restart eligibility unclear
- [BLOCKING] Core Rule 6 vs F2: White-POV scores vs "bot-POV" loss, no conversion step; Black bot gets negative loss → random play; no AC for Black-to-move `play`
- [BLOCKING] Core Rule 5 / F3: `play` with `truncated` or null score undefined (only `analyse` covered)
- [RECOMMENDED] F3 / AC 16: rng draw count and `uniform` definition unspecified
- [RECOMMENDED] Level table / F4: `beginner-4` "near Skill 0" contradicts measured Skill 0 (14/20 queen capture, n=20) vs P_tactic 0.97
- [RECOMMENDED] Level table: no metric for "hay treo quân" (unforced hang rate)
- [RECOMMENDED] Acceptance Criteria: AC 24 has no fixture; no AC for `go depth <level>`, owner-initiated cancel of queued request; numbering out of order
- [RECOMMENDED] Registry: `analysis_depth`, `analysis_time_cap_ms`, `play_time_cap_ms` unregistered though mistake-detection constrains `analysis_depth`
- [RECOMMENDED] Interactions: live check (2 sequential analyses) shares FIFO with bot `play`, ~3 s worst case, no priority/precompute rule
- [RECOMMENDED] Core Rule 10: rule-based draws (K v K, halfmove ≥ 100) not covered
- Owner decision: GPL-3.0 (Open Question 1) affects commercial release; ADR needed before more systems depend on it
Reviewed-Content-Hash: design/gdd/stockfish-integration.md b05e46f6ef1034555685978288c35a817384848f
Reviewed-Content-Hash: design/registry/entities.yaml 552a732bd9eb6ed68ed492c2802dbf07883b7048
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md cb1693938c45012b43bba8620a21078a4d83f74c
Reviewed-Content-Hash: design/gdd/curriculum.md b6ab39c38995668b3877aac865e23caafa37ed59
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/consequence-replay.md de2bbc5b9eba1555beba088ca67ffefd9fe8f7a7
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5

## Review — 2026-12-04 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 7
Summary: All 3 prior blockers resolved (restarting state, F2 perspective conversion, truncated/null `play`); F2/F3/F4 and AC 14/15/26 arithmetic re-verified; registry levels and constants match. Remaining items are failure-path precision gaps, not design flaws. GPL-3.0 owner decision still open (ADR absent).
Prior verdict resolved: Yes
Findings:
- [RECOMMENDED] States: crash while `ready` has no transition; no AC for crash in `stopping`; no watchdog if `bestmove` never arrives after `stop`
- [RECOMMENDED] Core Rule 5 / F2: truncated MultiPV scoring unspecified (bound flags, last completed iteration per multipv, sort) — can break loss >= 0
- [RECOMMENDED] Core Rule 9 / AC 21: fallback order after illegal engine move undefined; exhausting candidates fails `play` (contradicts "ván bị kẹt" rationale) — reuse first-legal-move last resort
- [RECOMMENDED] Core Rule 10 / Edge Cases: hard-coded half-move >= 100 conflicts with chess-rules `fide` (150); request has no draw-mode field; `evaluate` on ended position omits draws
- [RECOMMENDED] Registry: MATE_CP (shared with mistake-detection), engine_load_timeout_ms, engine_restart_max unregistered
- [RECOMMENDED] Acceptance Criteria: AC 16 not pass/fail (rng sequences [0.12,0.99]->cand 8, [0.55,0.99]->cand 3); AC 24 fixture missing; no device AC for `play` latency; AC 8 position unreachable; AC 25 out of order
- [RECOMMENDED] Open Questions: merge duplicate GPL items 1 and 7
- Owner decision: GPL-3.0 and commercial distribution — ADR required before more systems depend on bundled Stockfish
Reviewed-Content-Hash: design/gdd/stockfish-integration.md 78661da3082ba161fbc2a8923c020299e6b36a5b
Reviewed-Content-Hash: design/registry/entities.yaml 406ca58e64ee050fc72e2f6dc40c61c4840f463b
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md cb1693938c45012b43bba8620a21078a4d83f74c
Reviewed-Content-Hash: design/gdd/curriculum.md d5d913c1138f33e03683acde84ffbba07c30dbe4
Reviewed-Content-Hash: design/gdd/mistake-detection.md 36bbfa363296abe6434fdb868f599e90c4b8a364
Reviewed-Content-Hash: design/gdd/consequence-replay.md f456f4b2a083c67ee48f46ef302a3a4f1df7f0f0
Reviewed-Content-Hash: design/gdd/game-concept.md 529924926db19ba939f093d00f3ae7b0fced71d5
