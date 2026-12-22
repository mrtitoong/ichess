# Story 003: analyse UCI sequence and results

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The per-request UCI sequence and result assembly for `analyse`: a fresh `ucinewgame` every time, the `position fen … moves …` line, the time cap that stops a search and marks it truncated, and PV re-validation through `rules`.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: Per request: `ucinewgame`, `setoption name MultiPV value <k or N>`, `isready` → `readyok`, `position fen <F> [moves …]`, `go depth <D>`. A cap timer sends a cap stop (its `bestmove` belongs to the request) and marks `truncated` if depth < D. Lines are keyed by `multipv` index; the latest scored `info` wins; PV is cut at its first illegal move. Scores are reported from White's point of view.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: The engine reports scores relative to the side to move (spike 2026-12-18); the parser converts to White's view. Exact command order and token handling (`lowerbound`/`upperbound`, `stop` on an idle engine) are fixed by the [Int] tests of story 009, not by this text alone.

**Control Manifest Rules (this layer)**:
- Required: send `ucinewgame` before every request; return scores from White's point of view
- Required: re-validate every returned move with `rules` and truncate a PV at its first illegal move
- Forbidden: sending UCI or parsing engine output outside `engine`

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 6: **GIVEN** yêu cầu có FEN và `moves = [e2e4, e7e5]`, **WHEN** gửi, **THEN** engine nhận đúng `position fen <FEN> moves e2e4 e7e5`. **GIVEN** `moves` chứa một nước không hợp lệ, **THEN** trả `invalid-fen`.
- [ ] AC 10: **GIVEN** bất kỳ, **WHEN** gửi hai `analyse` liên tiếp, **THEN** engine nhận `ucinewgame` trước mỗi lệnh `go`, và lệnh `go` là `go depth 14`.
- [ ] AC 11: **GIVEN** engine giả mới tới depth 9 thì đã hết 1500 ms, **WHEN** `analyse`, **THEN** gửi `stop`, và kết quả có `depth = 9`, `truncated = true`. **GIVEN** hết giờ khi chưa có dòng `info` nào có điểm, **THEN** `score = null`, `truncated = true`.
- [ ] AC 12: **GIVEN** engine trả PV `[a, b, c, d]` mà c không hợp lệ sau a, b, **WHEN** nhận kết quả, **THEN** PV trả ra là `[a, b]`.

---

## Implementation Notes

*Derived from ADR-0003 §5, §6:*

- `go depth` reads `analysis_depth`, the cap `analysis_time_cap_ms`, both from `deps.tuning`.
- When truncated, `depth` is the lowest depth reached across the returned lines.
- An illegal returned move fails `analyse` with `illegal-engine-move` (tested in story 008 with AC 21).
- Fewer legal moves than k → `N_eff` lines.

---

## Out of Scope

- Story 004: queueing and supersede
- Story 007-008: `play`
- Story 009: the same behaviour against the real engine

---

## Files

- `src/foundation/engine/uci.ts`
- `src/foundation/engine/engine-core.ts`
- `tests/unit/engine/analyse.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-003 analyse UCI sequence and results** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/analyse.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-001-engine-core-load.md`, `production/epics/chess-rules/story-003-apply-moves.md`
- Unlocks: `production/epics/stockfish-integration/story-009-node-transport-real-engine.md`
