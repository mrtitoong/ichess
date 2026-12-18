# Architecture Traceability Index
Last Updated: 2026-12-17 (fourth review of the day, after ADR-0012)
Engine: Web — Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1
Source: `/architecture-review` full, workflow standard — `docs/architecture/architecture-review-2026-12-17d.md`

## Coverage Summary
- Total requirements: 29
- Covered (Accepted ADR): 0 (0%)
- Covered (Proposed ADR): 25 (86%)
- Partial: 4
- Gaps: 0

Requirements are system-level (GDD Detailed Design sections not read whole). IDs are registered in `docs/architecture/tr-registry.yaml`. 🟡 is not a pass state: every row needs its ADR(s) Accepted, in the order 0001, 0002, 0004, 0005, 0011, 0003, 0006, 0007, 0008, 0009, 0010, 0012 (ADR-0002 also gated on confirming Playwright `webServer` behaviour; the ADR-0011 spike is concluded, 2026-12-17).

## Full Matrix

| Requirement ID | GDD | Requirement | ADR Coverage | Status |
|---|---|---|---|---|
| TR-chess-rules-001 | chess-rules | Wrap chess.js 1.4.0; systems exchange FEN and UCI only | ADR-0004, ADR-0001 §2 | 🟡 |
| TR-chess-rules-002 | chess-rules | `free-move` exercise mode | ADR-0004 §5 | 🟡 |
| TR-stockfish-001 | stockfish-integration | Stockfish 19 lite WASM, single-thread, one Worker | ADR-0002, ADR-0003 | 🟡 |
| TR-stockfish-002 | stockfish-integration | Worker + wasm packaging under Vite 8; GPL-3.0 | ADR-0002 (packaging); ADR-0003 §8 leaves licence an Open Decision | ⚠️ licence undecided |
| TR-stockfish-003 | stockfish-integration | Weakening layer `beginner-1…4`; shared FIFO with owner supersede | ADR-0003 §2, §5 | 🟡 |
| TR-board-001 | interactive-board | Board and pieces rendered in SVG + DOM | ADR-0009 §5 | 🟡 |
| TR-board-002 (revised 2026-12-17) | interactive-board | Pointer and touch input; modes `play`/`view`/`select`; `move-played`, `move-landed`, `square-tapped` (keyboard deferred: GDD OQ 2) | ADR-0009 §1–3, ADR-0001 `EventMap` | 🟡 |
| TR-board-003 | interactive-board | Colour-blind-safe annotation layer; slide animation; reduced motion | ADR-0009 §3, §4, §5 (colour values: art bible) | 🟡 |
| TR-board-004 | interactive-board | F2 constants from data; build fails on `anim_max_ms`/`view_anim_ms` > `ply_delay_ms` or `return_anim_ms` > `anim_max_ms`; input feedback ≤ 100 ms | ADR-0008 `board` section + constraints; ADR-0009 §2 + device validation (≤ 100 ms) | 🟡 |
| TR-curriculum-001 | curriculum | Lesson data in files, validated at build | ADR-0006 §4 | 🟡 |
| TR-curriculum-002 | curriculum | File format and loading strategy | ADR-0006 §1–3 | 🟡 |
| TR-mistake-detection-001 | mistake-detection | 3 mistake types; test-position suite; scan contract | ADR-0001 (edge), ADR-0003 (`analyse`); final call signatures open (architecture OQ 5, GDD OQ 10) | ⚠️ |
| TR-mistake-detection-002 | mistake-detection | Tuning constants from data; data file rejected at build (AC 15) | ADR-0008 `mistakeDetection` section, `loss-vs-material`, `verdict-le-depth` | 🟡 |
| TR-mistake-detection-003 | mistake-detection | Rules part ≤ 50 ms per move on PC (AC 31) | ADR-0004 Performance (qualitative, no number) | ⚠️ |
| TR-consequence-replay-001 | consequence-replay | Replay on a game copy via board `showFrame` | ADR-0004 `copy`; ADR-0009 Key Interfaces (`showFrame` object form, `motion`) | 🟡 |
| TR-consequence-replay-002 | consequence-replay | Tuning constants from data; build rejects `replay_max_plies < 3` and auto-play over `auto_play_max_ms` (AC 38) | ADR-0008 `replay` section, `replay-auto-gate` | 🟡 |
| TR-lesson-runner-001 | lesson-runner | Exercise state machine; events `exercise-result`, `practice-complete`, `check-graded` | ADR-0001 §4 bus; ADR-0010 §3 (`exercise-result` emitted after the solving move's `move-landed`); `exercise-result` / `check-graded` payloads TBD (architecture OQ 5) | ⚠️ |
| TR-mastery-001 | mastery-check | Unlock and pass state, persisted | ADR-0005, ADR-0001 | 🟡 |
| TR-mastery-002 | mastery-check | `pass_pct` from data; build fails outside 51–100 (AC 17) | ADR-0008 `mastery` section | 🟡 |
| TR-ai-opponent-001 | ai-opponent | Game-session controller; emits `game-ended`, `scan-finished`; AC 12 ordering | ADR-0001 §4, ADR-0003, ADR-0005 (`gameId`) | 🟡 |
| TR-ai-opponent-002 | ai-opponent | Coached: learner move → bot move median ≤ 1000 ms, max ≤ 4600 ms on PC (AC 29) | ADR-0003 §9 (critical path allocated, worst case 4550 ms, levers are data; median NOT SOURCEABLE, measured in AC 29 on PC + tablet) | 🟡 |
| TR-post-game-001 | post-game-analysis | Mistake list by topic linking to lessons | ADR-0006 `lessonForTopic`, ADR-0001 edges | 🟡 |
| TR-local-storage-001 | local-storage | Browser storage, whole-record writes, other-tab detection, quota | ADR-0005 | 🟡 |
| TR-mistake-log-001 | mistake-log | Per-game records, before/after metric, JSON export file per device | ADR-0005 (store, `deviceId`, `max_games`), ADR-0008 `mistakeLog`, ADR-0012 (export file and `FileSaver`; amended 2026-12-17: PGN replay calls `rules.external` for externally ended games, blocked on `GameResult` / `ExternalEvent` definition in ADR-0004 or shared-types) | 🟡 |
| TR-i18n-001 | i18n | String keys, file format, plurals, build-time key checks | ADR-0007 | 🟡 |
| TR-home-001 | home-navigation | Single screen router, 7 screens | ADR-0001 §5, ADR-0011 (`ScreenRouter`) | 🟡 |
| TR-home-002 | home-navigation | Screen routing: URL or not, browser Back button | ADR-0011 (URL never changes; Back asks first, entry re-added only from Stay, amended 2026-12-17 after spike run 1; spike concluded, Chrome desktop only, other targets untested by owner decision) | 🟡 |
| TR-audio-001 | feedback-audio | Web Audio; unlock on `pointerup`/`click`/`keydown`; persisted mute | ADR-0010 (decoded buffers behind injected `SoundPlayer`; gestures forwarded for the whole session; `settings/audio`) | 🟡 |
| TR-build-001 | CLAUDE.md, project.yaml | `build:single` vs Stockfish worker/wasm conflict | ADR-0002 §5 | 🟡 |

## Known Gaps

None (no requirement without an ADR).

Partial rows and their route out: TR-stockfish-002 (licence decision, owner + legal advice), TR-mistake-detection-001 and TR-lesson-runner-001 (payloads and signatures in the first ai-opponent / runner story, architecture OQ 5), TR-mistake-detection-003 (number in ADR-0004 Performance or the story).

## Superseded Requirements
None. TR-board-002 was reworded on 2026-12-17 (same ID): keyboard control moved out of the requirement into interactive-board Open Question 2 (owner decision).
