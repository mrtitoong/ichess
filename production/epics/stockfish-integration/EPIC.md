# Epic: Stockfish Integration

> **Layer**: Foundation
> **GDD**: design/gdd/stockfish-integration.md
> **Architecture Module**: `engine` (#2)
> **Status**: Ready
> **Stories**: 11 stories — see the Stories table below

## Overview

The chess engine layer. It runs Stockfish 19.0.1 lite (WASM, single thread) in one Web Worker so analysis never blocks the UI, behind a narrow API: `play` (by named level `beginner-1…4`), `analyse`, `levels`, `state`, `cancel`. Callers send FEN (plus optional `moves`) and get UCI moves and scores back; they never see UCI or the worker. The module owns the UCI protocol, one shared FIFO queue with per-owner supersede, the strength-reduction layer, the load/crash state machine (load timeout, restart cap), and re-validation of every engine move through `rules`. Transport is injected so the module is tested without a browser. The GPL-3.0 licence stays an Open Decision (ADR-0003 §8) and gates release, not coding.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0003: Stockfish engine: packaging, worker protocol and licence status | Engine API, FIFO with owner supersede, weakening layer, state machine, injected transport; GPL left open | HIGH |
| ADR-0002: Build, packaging and release | Worker and wasm files under `public/`, kept out of `build:single` | HIGH |
| ADR-0008: Tuning data and build-time constant checks | Engine caps, timeouts, restart max and level table read from the `engine` section of `tuning.json` | LOW |
| ADR-0001: Layers, event bus and composition root | `engine → rules` is an allowed same-layer edge; built only in `app` | MEDIUM |

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-stockfish-001 | Stockfish 19 lite WASM, single-thread, one Web Worker | ADR-0002, ADR-0003 ✅ |
| TR-stockfish-002 | Worker + wasm packaging under Vite 8; GPL-3.0 licence decision | ADR-0002 ✅ (licence: ADR-0003 §8 Open Decision, release gate) |
| TR-stockfish-003 | Strength-reduction layer, levels beginner-1..4; one shared FIFO queue with owner supersede | ADR-0003 §2, §5 ✅ |

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | Engine core, load handshake and load timeout | Logic | Ready | ADR-0003, ADR-0008, ADR-0001 |
| 002 | Request validation before the queue | Logic | Ready | ADR-0003 |
| 003 | analyse UCI sequence and results | Logic | Ready | ADR-0003 |
| 004 | Shared FIFO queue and owner supersede | Logic | Ready | ADR-0003 |
| 005 | Crash and restart | Logic | Ready | ADR-0003 |
| 006 | Bot loss formula and candidate set | Logic | Ready | ADR-0003 |
| 007 | play request | Logic | Ready | ADR-0003 |
| 008 | play fallbacks, illegal moves and F4 | Logic | Ready | ADR-0003 |
| 009 | NodeTransport and the real engine under Vitest | Integration | Ready | ADR-0003, ADR-0002 |
| 010 | Browser packaging, WorkerTransport and E2E | Integration | Ready | ADR-0002, ADR-0003 |
| 011 | Club tablet performance | Integration | Ready | ADR-0003, ADR-0002 |

Outside this epic: Core Rule 2 (no raw UCI from callers) is a code-review item, also enforced by the layer guard; ai-opponent AC 15 and AC 29 belong to the ai-opponent epic. Story 011 needs the authored fixture `tests/fixtures/stockfish/midgame-50.json`. GPL-3.0 remains a release gate (ADR-0003 §8).

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/stockfish-integration.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
