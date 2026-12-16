# Architecture Traceability Index
Last Updated: 2026-12-11
Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
Source: `/architecture-review` full, workflow standard — `docs/architecture/architecture-review-2026-12-11.md`

## Coverage Summary
- Total requirements: 29
- Covered (Accepted ADR): 0 (0%)
- Covered (Proposed ADR): 13 (45%)
- Partial: 8
- Gaps: 8

Requirements are system-level (GDD Detailed Design sections not read whole). IDs are registered in `docs/architecture/tr-registry.yaml`.

## Full Matrix

| Requirement ID | GDD | Requirement | ADR Coverage | Status |
|---|---|---|---|---|
| TR-chess-rules-001 | chess-rules | Wrap chess.js 1.4.0; systems exchange FEN and UCI only | ADR-0004, ADR-0001 §2 | 🟡 |
| TR-chess-rules-002 | chess-rules | `free-move` exercise mode | ADR-0004 §5 | 🟡 |
| TR-stockfish-001 | stockfish-integration | Stockfish 19 lite WASM, single-thread, one Worker | ADR-0002, ADR-0003 | 🟡 |
| TR-stockfish-002 | stockfish-integration | Worker + wasm packaging under Vite 8; GPL-3.0 | ADR-0002 (packaging); ADR-0003 §8 leaves licence an Open Decision | ⚠️ licence undecided |
| TR-stockfish-003 | stockfish-integration | Weakening layer `beginner-1…4`; shared FIFO with owner supersede | ADR-0003 §2, §5 | 🟡 |
| TR-board-001 | interactive-board | Board and pieces rendered in SVG + DOM | architecture.md Technology Decisions only; no ADR | ❌ |
| TR-board-002 | interactive-board | Pointer/touch/keyboard input; modes `play`/`view`/`select`; `move-played` / `move-landed` | ADR-0001 (events in `EventMap`) only; input handling undecided | ⚠️ |
| TR-board-003 | interactive-board | Colour-blind-safe annotation layer; slide animation; reduced motion | — | ❌ |
| TR-board-004 (new) | interactive-board | F2 animation constants (`anim_*_ms`, `view_anim_ms`, `return_anim_ms`) from data; build fails when `anim_max_ms`/`view_anim_ms` > `ply_delay_ms` or `return_anim_ms` > `anim_max_ms`; input feedback ≤ 100 ms | — | ❌ |
| TR-curriculum-001 | curriculum | Lesson data in files, validated at build | ADR-0006 §4 | 🟡 |
| TR-curriculum-002 | curriculum | File format and loading strategy | ADR-0006 §1–3 | 🟡 |
| TR-mistake-detection-001 | mistake-detection | 3 mistake types; test-position suite; scan contract | ADR-0001 (edge), ADR-0003 (`analyse`); final call signatures open (architecture OQ 5) | ⚠️ |
| TR-mistake-detection-002 (new) | mistake-detection | Tuning constants from data; data file rejected at build on constraint violation (AC 15) | — | ❌ |
| TR-mistake-detection-003 (new) | mistake-detection | Rules part ≤ 50 ms per move on PC (AC 31) | ADR-0004 Performance (qualitative, no number) | ⚠️ |
| TR-consequence-replay-001 | consequence-replay | Replay on a game copy via board `showFrame` | ADR-0004 `copy`; ADR-0001 edges; `showFrame` contract only in architecture.md | ⚠️ |
| TR-consequence-replay-002 (new) | consequence-replay | Tuning constants from data; build rejects `replay_max_plies < 3` and auto-play over `auto_play_max_ms` (AC 38) | — | ❌ |
| TR-lesson-runner-001 | lesson-runner | Exercise state machine; events `exercise-result`, `practice-complete`, `check-graded` | ADR-0001 §4 bus; `exercise-result` / `check-graded` payloads TBD (architecture OQ 5) | ⚠️ |
| TR-mastery-001 | mastery-check | Unlock and pass state, persisted | ADR-0005, ADR-0001 | 🟡 |
| TR-mastery-002 (new) | mastery-check | `pass_pct` from data; build fails outside 51–100 (AC 17) | — | ❌ |
| TR-ai-opponent-001 | ai-opponent | Game-session controller; emits `game-ended`, `scan-finished`; AC 12 ordering | ADR-0001 §4, ADR-0003, ADR-0005 §6 (`gameId`) | 🟡 |
| TR-ai-opponent-002 (new) | ai-opponent | Coached: learner move → bot move median ≤ 1000 ms, max ≤ 4600 ms on PC (AC 29) | ADR-0003 Performance (spike numbers per search; no budget split across analyse + play) | ⚠️ |
| TR-post-game-001 | post-game-analysis | Mistake list by topic linking to lessons | ADR-0006 `lessonForTopic`, ADR-0001 edges | 🟡 |
| TR-local-storage-001 | local-storage | Browser storage, whole-record writes, other-tab detection, quota | ADR-0005 | 🟡 |
| TR-mistake-log-001 | mistake-log | Per-game records, before/after metric, JSON export file per device | ADR-0005 (store, `deviceId`, `max_games`); export-file mechanism undecided | ⚠️ |
| TR-i18n-001 | i18n | String keys, file format, plurals, build-time key checks | ADR-0007 | 🟡 |
| TR-home-001 | home-navigation | Single screen router, 7 screens | ADR-0001 §5 | 🟡 |
| TR-home-002 (new) | home-navigation | Screen routing: URL or not, browser Back button (GDD: "becomes an ADR … before code", OQ 1) | — (architecture.md defers "URL routing rules" to `/ux-design`) | ❌ |
| TR-audio-001 | feedback-audio | Web Audio; unlock on `pointerup`/`click`/`keydown`; persisted mute | — (Required ADR #9 not written) | ❌ |
| TR-build-001 | CLAUDE.md, project.yaml | `build:single` vs Stockfish worker/wasm conflict | ADR-0002 §5 | 🟡 |

## Known Gaps

| Gap | Requirements | Suggested ADR |
|---|---|---|
| Tuning data and build-time constant checks (one shared ADR, owner decision 2026-12-11) | TR-board-004, TR-mistake-detection-002, TR-consequence-replay-002, TR-mastery-002 | `/architecture-decision tuning data and build-time constant checks` |
| Board rendering, input, animation (Required ADR #8, Core) | TR-board-001, TR-board-003 (TR-board-002 partial) | `/architecture-decision board rendering, input and animation` |
| Screen routing, URL, browser Back (ADR before code, owner decision 2026-12-11) | TR-home-002 | `/architecture-decision screen routing and browser Back` |
| Feedback audio (Required ADR #9) | TR-audio-001 | `/architecture-decision feedback audio` |

## Superseded Requirements
None.
