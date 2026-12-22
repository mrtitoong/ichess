# Story 009: FEN, PGN and engine export

> **Epic**: Chess Rules
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The three outputs other systems consume: FEN text, PGN (stored in the game record at game end, ADR-0012) and the `{ fen, moves }` pair the engine receives so it can see repetitions.

**GDD**: `design/gdd/chess-rules.md`
**Requirement**: `TR-chess-rules-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Chess rules wrapper over chess.js 1.4.0
**ADR Decision Summary**: FEN is the library's text. PGN is replayed into a fresh `Chess(startFen)` with headers Event, Date, White, Black and Result set from the wrapper's own result; for a non-standard start the library adds `SetUp` and `FEN`, which the wrapper asserts. Engine export is the position after the last capture or pawn move plus the UCI moves since.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5; chess.js 1.4.0) | **Risk**: MEDIUM
**Engine Notes**: Probed: the library writes `*` as result unless told; it adds `SetUp "1"` and `FEN` for a non-standard start. `loadPgn` is never used as a source of truth (re-reading in AC 21 is a test-side check only).

**Control Manifest Rules (this layer)**:
- Required: in `free-move`, PGN and engine export return `export-not-standard`
- Forbidden: reading game state from `loadPgn` or the library's history

---

## Acceptance Criteria

*From GDD `design/gdd/chess-rules.md`, scoped to this story:*

- [ ] AC 21: **GIVEN** vị trí chuẩn, **WHEN** đi `e2e4` rồi xuất FEN, **THEN** ra `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1`. † **GIVEN** ván ở AC 10, **WHEN** xuất PGN, **THEN** có `[Result "0-1"]` và chuỗi `1. f3 e5 2. g4 Qh4# 0-1`. **WHEN** đọc lại PGN đó, **THEN** FEN cuối giống ván gốc.
- [ ] AC 33: **GIVEN** `4k3/P7/8/8/8/8/8/4K3 w - - 0 1`, **WHEN** đi `a7a8q` rồi xuất PGN, **THEN** có `[SetUp "1"]` và `[FEN "4k3/P7/8/8/8/8/8/4K3 w - - 0 1"]`; đọc lại ra FEN `Q3k3/8/8/8/8/8/8/4K3 b - - 0 1`.
- [ ] AC 38: **GIVEN** ván đi `e2e4 e7e5 g1f3`, **WHEN** xuất cho Stockfish, **THEN** FEN gốc bằng FEN của chính ván sau `e7e5` (lấy từ ván) và danh sách nước là [`g1f3`]. **GIVEN** ván ở AC 13, **THEN** danh sách nước chứa đủ 8 nước Mã kể từ nước Tốt/bắt quân gần nhất.
- [ ] AC 42: **GIVEN** ván `exercise` (AC 22 sau 1 nước), **WHEN** xuất cho Stockfish, **THEN** bị từ chối `export-not-standard`.

---

## Implementation Notes

*Derived from ADR-0004 §6 and Key Interfaces:*

- `fen(g)`, `pgn(g, headers): R<string>`, `engineExport(g): R<{ fen; moves }>`.
- AC 42 needs an `exercise` game (story 010); if story 010 is not done yet, that criterion's test moves to story 010.

---

## Out of Scope

- ADR-0012 / ai-opponent epic: building and storing the PGN at game end
- Stockfish-integration epic: consuming `engineExport`

---

## Files

- `src/foundation/rules/exports.ts`
- `tests/unit/rules/exports.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **CR-009 FEN, PGN and engine export** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/rules/exports.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/chess-rules/story-005-board-game-end.md`
- Unlocks: None
