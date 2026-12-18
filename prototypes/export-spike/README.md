<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Export spike (ADR-0012, mistake-log AC 32)

**Hypothesis:** rebuilding each game's PGN at export time (replay with chess.js, then `pgn()`, then pretty JSON)
fits AC 32: 200 games in ≤ 1000 ms on the PC. And a Blob + hidden `<a download>` click saves the file in real Chrome.

**Status:** concluded 2026-12-18. **Refuted** for the replay; download confirmed.

## How to run (from the repo root)
```bash
cd prototypes/export-spike && npm install && node gen-games.mjs && node run-node.mjs && node breakdown.mjs && cd ../..
SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/export-spike/run-chrome.mjs
```
`gen-games.mjs` writes 200 seeded random games (15 916 plies, at most 80 per game) to `games.json`, which is gitignored.

## Findings
| Measurement | Result |
|---|---|
| Node 24.19, raw chess.js 1.4.0, full export (median of 7) | 1927 ms; with a repetition map like the wrapper's: 1735 ms |
| Breakdown in Node | replay 1126 ms, `pgn()` 686 ms, `JSON.stringify(…, null, 2)` 1 ms (470 KB) |
| Chrome 159, full export (median of 5) | 1449 ms raw, 1421 ms with the repetition map |
| Chrome 159, Blob + `<a download>` inside a click | one download, `suggestedFilename` as given, content parses with `schemaVersion: 1` |

- These numbers are a lower bound: the real `rules` wrapper does more work per move than raw chess.js.
- The tablets were not measured; they will be slower.
- **Decision (owner, 2026-12-18):** ai-opponent builds `pgn` from the live game at game end, and the record
  carries it. Export then runs only the metric and `JSON.stringify`. ADR-0012 Decision 1 and the ai-opponent,
  mistake-log and chess-rules GDDs were amended.

## Files
`gen-games.mjs`, `build-export.js` (shared by Node and Chrome), `run-node.mjs`, `breakdown.mjs`, `run-chrome.mjs`.
