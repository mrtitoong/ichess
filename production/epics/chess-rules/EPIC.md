# Epic: Chess Rules

> **Layer**: Foundation
> **GDD**: design/gdd/chess-rules.md
> **Architecture Module**: `rules` (#1)
> **Status**: Ready
> **Stories**: Not yet created — run `/create-stories chess-rules`

## Overview

The rules layer under every other system. It wraps chess.js 1.4.0 (FIDE rules) and holds one game's state: legal moves, side to move, check, end of game and its kind (checkmate, stalemate, insufficient material, threefold repetition, 50-move rule), FEN in and out, PGN out. Other systems talk to it only in FEN and UCI and never infer chess rules themselves. It exposes create-from-FEN, apply UCI, copy game, end kind and UCI→SAN, plus a `free-move` exercise mode for the curriculum (positions without the opponent's king, consecutive learner moves). It uses no browser API.

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0004: Chess rules wrapper over chess.js 1.4.0 | Thin wrapper, FEN/UCI only at the boundary, `GameResult`/`ExternalEvent` types, `free-move` mode | MEDIUM |
| ADR-0001: Layers, event bus and composition root | `rules` is Foundation; imports nothing from upper layers; built only in `app` | MEDIUM |

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-chess-rules-001 | Wrap chess.js 1.4.0; systems exchange FEN and UCI only | ADR-0004, ADR-0001 §2 ✅ |
| TR-chess-rules-002 | `free-move` exercise mode | ADR-0004 §5 ✅ |

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/chess-rules.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
