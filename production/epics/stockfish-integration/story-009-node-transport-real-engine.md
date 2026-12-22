# Story 009: NodeTransport and the real engine under Vitest

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Runs the real `stockfish-19-lite-single.js` in Node under Vitest through a `NodeTransport`, so the [Int] criteria check the actual engine's output, score sign and determinism. The approach was proven by `prototypes/stockfish-vitest-spike/` (2026-12-18).

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status; ADR-0002: Build, packaging and release
**ADR Decision Summary**: `NodeTransport` (tests only) loads `stockfish` with `createRequire(import.meta.url)`, defers every `send` out of the engine callback with `setImmediate`, and is terminated in teardown; fake timers are never used around it. [Int] criteria run against it.
**ADR Version**: ADR-0003 2026-12-10 (re-verified 2026-12-18); ADR-0002 2026-12-10

**Engine**: Web (Vitest 5.0.5, Node 24; stockfish 19.0.1 lite-single) | **Risk**: HIGH
**Engine Notes**: Spike 2026-12-18: Vitest 5 runs the engine via `createRequire` + Node API, 4/4; scores are relative to the side to move; sending synchronously inside the callback crashes the wasm (5/5) and Vitest reports `RuntimeError: unreachable`. A local `declare module 'stockfish'` gives types.

**Control Manifest Rules (this layer)**:
- Required: pin `stockfish` exactly at 19.0.1; in the Node transport, `createRequire`, defer every `send`, `terminate()` in teardown, no fake timers
- Forbidden: importing from `prototypes/`

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md` and ADR-0003 Validation Criteria, scoped to this story:*

- [ ] ADR-0003 Validation 1: a real-engine smoke test under Vitest 5 loads the engine to `ready` and answers one `analyse`, and the run exits cleanly after `terminate()`.
- [ ] AC 8: **GIVEN** FEN `rnb1kbnr/pppp1ppp/8/4p3/3q4/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3`, **WHEN** `analyse` với k = 3, **THEN** trả 3 dòng, dòng 1 là `f3d4` với điểm cp > 500, và các điểm giảm dần.
- [ ] AC 9: **GIVEN** vị trí sau `startpos moves e2e4 e7e5 g1f3`, **WHEN** `analyse` 2 lần liên tiếp, **THEN** cả hai lần cho cùng nước, cùng điểm và cùng PV.
- [ ] AC 13 + AC 14 (as `analyse` k = 1, ADR-0003 Validation 3): `4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1` → `score_white` cp > 0; `rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2` → `mate −1`; `r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4` → `mate +1`, move `h5f7`.

---

## Implementation Notes

*Derived from ADR-0003 §3 and ADR-0002 Decision 6:*

- **Open choice for this story:** ADR-0002 says Vitest tests that run the engine in Node "need their own `include` or a Vitest `projects` entry in the one root config"; neither is chosen yet. Pick one here, record it in the story's completion notes, and keep `prototypes/` out of every `include`.
- These tests are slow (real searches); they must not run inside the `unit` project.
- First-[Int] facts to settle (ADR-0003 §6): command order, mate sign, `lowerbound`/`upperbound` tokens, `stop` on an idle engine, `position fen … moves …`.
- `.vitest/` is git-ignored; every `expect(...).resolves` is awaited.

---

## Out of Scope

- Story 010: the browser `WorkerTransport` and packaging

---

## Files

- `package.json` (`stockfish` 19.0.1 exact)
- `vite.config.ts` (Vitest include or project for engine tests)
- `tests/integration/engine/node-transport.ts`
- `tests/integration/engine/stockfish.d.ts`
- `tests/integration/engine/real-engine.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-009 NodeTransport and the real engine under Vitest** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/integration/engine/real-engine.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-003-analyse-sequence.md`
- Unlocks: None
