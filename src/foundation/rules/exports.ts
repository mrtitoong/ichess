// PGN and engine export (GDD Core Rule 9; ADR-0004 §6; story 009). FEN export
// is the library's own text and lives with the other queries in rules.ts.
import { DEFAULT_POSITION } from 'chess.js';
import { replayMoves } from './apply';
import type { EngineExport, GameData, GameResult, PgnHeaders, R, RulesDeps } from './types';

/** An exercise position has no opponent king, so neither export accepts it. */
const notStandard = (detail: string): { ok: false; error: { code: 'export-not-standard'; detail: string } } => ({
  ok: false,
  error: { code: 'export-not-standard', detail },
});

/** The PGN result tag for the wrapper's result; `*` while there is none. */
function resultTag(result: GameResult | undefined): string {
  if (result === undefined) return '*';
  if (result.winner === 'draw') return '1/2-1/2';
  return result.winner === 'w' ? '1-0' : '0-1';
}

/**
 * The game as PGN: the move list replayed on a fresh library instance from the
 * start FEN, the caller's headers, and `Result` from the wrapper's own result.
 * An empty header value keeps the library's unknown marker (`?`, or
 * `????.??.??` for the date). A double quote in a value becomes `'`, because
 * chess.js 1.4.0 can neither escape nor read one. A non-standard start must
 * carry `SetUp "1"` and `FEN`; if the library leaves them out, or throws, the
 * fault is logged and the export refused with `export-not-standard`, as is an
 * exercise game.
 *
 * @example
 * exportPgn(data, { event: 'Club night', date: '2026.12.22', white: 'An', black: 'Binh' }, deps.log);
 * // { ok: true, value: '[Event "Club night"]\n...\n\n1. f3 e5 2. g4 Qh4# 0-1' }
 */
export function exportPgn(data: GameData, headers: PgnHeaders, log: RulesDeps['log']): R<string> {
  if (data.state === 'exercise') return notStandard('an exercise game has no PGN');
  try {
    const chess = replayMoves(data.startFen, data.moves);
    const tags = [
      ['Event', headers.event],
      ['Date', headers.date],
      ['White', headers.white],
      ['Black', headers.black],
    ] as const;
    for (const [tag, value] of tags) {
      if (value !== '') chess.setHeader(tag, value.replaceAll('"', "'"));
    }
    chess.setHeader('Result', resultTag(data.result));
    if (data.startFen !== DEFAULT_POSITION) {
      const written = chess.getHeaders();
      if (written['SetUp'] !== '1' || written['FEN'] !== data.startFen) throw new Error('library left out SetUp/FEN');
    }
    return { ok: true, value: chess.pgn() };
  } catch (err) {
    log(`rules: internal error writing PGN from "${data.startFen}"`, err);
    return notStandard('library could not write the PGN');
  }
}

/**
 * What the engine receives: the position right after the last capture or pawn
 * move (the start position if there was none) and the UCI moves since, so the
 * engine can see repetitions. An exercise game is refused with
 * `export-not-standard`.
 *
 * @example
 * // after e2e4 e7e5 g1f3
 * exportForEngine(data); // { ok: true, value: { fen: '<position after e7e5>', moves: ['g1f3'] } }
 */
export function exportForEngine(data: GameData): R<EngineExport> {
  if (data.state === 'exercise') return notStandard('an exercise game cannot be sent to the engine');
  // The clock counts half-moves since the last capture or pawn move. It also
  // includes the start FEN's own count, so it can exceed the move list.
  const since = Math.min(data.halfMoveClock, data.moves.length);
  return {
    ok: true,
    value: {
      fen: data.positions[data.positions.length - 1 - since]!,
      moves: data.moves.slice(data.moves.length - since).map((m) => m.uci),
    },
  };
}
