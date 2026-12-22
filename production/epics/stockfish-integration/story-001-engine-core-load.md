# Story 001: Engine core, load handshake and load timeout

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

First code in `foundation/engine`: the `EngineCore` built on an injected transport, clock, `rules` and `deps.tuning.engine`, with the load path of the state machine (`unloaded → loading → ready`, or `failed`). Everything is tested with a fake transport and fake clock; the real engine arrives in stories 009-010.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status; ADR-0008: Tuning data and build-time constant checks; ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: `EngineCore` takes a `TransportFactory`, a clock, `rules` and the `engine` tuning section by injection. At load it sends `uci` → `uciok`, `setoption name Skill Level value 20`, `isready` → `readyok`. A load error, crash or `engine_load_timeout_ms` while `loading` goes to `failed`, never to a restart. Every outcome is an `EngineResult`, never a rejected promise.
**ADR Version**: ADR-0003 2026-12-10; ADR-0008 2026-12-11; ADR-0001 2026-12-17

**Engine**: Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5; stockfish 19.0.1 lite-single) | **Risk**: HIGH
**Engine Notes**: Unit tests use a fake transport and fake clock only; fake timers must never surround `NodeTransport` (story 009).

**Control Manifest Rules (this layer)**:
- Required: build `EngineCore` on injected `EngineTransport`/`TransportFactory`, a clock, `rules`, and `deps.tuning` (section `engine`); read every limit and the level table from there
- Required: return every outcome as an `EngineResult`; resolve every request exactly once
- Required: a load error, crash or `engine_load_timeout_ms` in `loading` goes to `failed` (never restart from `loading`)
- Forbidden: importing `tuning.json` from the module; keeping a default for a missing key; creating the worker outside `engine`

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 2: **GIVEN** worker giả không bao giờ trả `readyok`, **WHEN** đã qua 10 000 ms (fake timers), **THEN** trạng thái là `failed` và một yêu cầu đã gửi trong lúc `loading` thất bại với `engine-unavailable`.
- [ ] AC 28: **GIVEN** lần nạp đầu quá `engine_load_timeout_ms`, **THEN** trạng thái là `failed` và không có lần khởi động lại nào (số lần vào `restarting` = 0).
- [ ] AC 20 (load part): **GIVEN** a fake transport answering `uciok` and `readyok`, **WHEN** the engine loads, **THEN** it sends `uci`, `setoption name Skill Level value 20`, `isready` in that order, ends in `ready`, and never sends `UCI_LimitStrength true`.

---

## Implementation Notes

*Derived from ADR-0003 §2-4, §7:*

- Interfaces (ADR-0003 §3-4): `EngineTransport { send; onLine; onCrash; terminate }`, `TransportFactory`, `EngineState`, `Score`, `EngineError`, `EngineResult<T>`, `Engine { play; analyse; levels; state; cancel }`. `createEngine(deps)` exported from `src/foundation/engine/index.ts`.
- `levels()` returns the names from `deps.tuning.levels`.
- A request sent while `loading` waits in the queue; it fails `engine-unavailable` when loading fails.
- Unit tests build tuning with `makeTuning()` (foundation-infrastructure story 006).
- Loading starts only when `app` calls it (no I/O at construction, ADR-0001 §5).

---

## Out of Scope

- Story 002: request validation
- Story 005: crash and restart after `ready`
- Story 009: `NodeTransport`; story 010: `WorkerTransport`

---

## Files

- `src/foundation/engine/index.ts`
- `src/foundation/engine/engine-core.ts`
- `src/foundation/engine/types.ts`
- `tests/unit/engine/fake-transport.ts`
- `tests/unit/engine/engine-load.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-001 Engine core, load handshake and load timeout** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/engine-load.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`, `production/epics/foundation-infrastructure/story-006-tuning-data-and-gate.md`
- Unlocks: every other story in this epic
