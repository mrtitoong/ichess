// The rules wrapper over chess.js 1.4.0 (ADR-0004; TR-chess-rules-001).
// chess.js is used only for legal moves, applying moves, inCheck,
// isCheckmate, isStalemate, FEN, SAN and PGN text. The wrapper owns every
// other piece of game state and never lets a library exception escape.
import { Chess } from 'chess.js';
import type { Fen, Square, UciMove } from '../shared-types';
import { runFenChecks } from './fen-checks';
import { GAME_STATE } from './types';
import type { CreateOptions, Game, GameData, GameStatus, R, Rules, RulesDeps, RulesError } from './types';

/** The standard starting position. */
export const START_FEN: Fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const DEFAULT_OPTIONS: CreateOptions = { drawMode: 'auto' };

/**
 * Repetition key of the library's current position (GDD Core Rule 6): FEN
 * fields 1-4. chess.js 1.4.0 prints the en passant square only when a legal
 * en passant capture exists (probed 2026-12-21), which is the FIDE 9.2 rule.
 */
function repetitionKey(chess: Chess): string {
  return chess.fen().split(' ').slice(0, 4).join(' ');
}

/**
 * Builds the rules module. Holds no state of its own; every game's state
 * lives in its handle.
 *
 * @example
 * // src/app/main.ts
 * const rules = createRules({ log: (msg, err) => console.error(msg, err) });
 * const r = rules.create();
 * if (r.ok) rules.legalMoves(r.value).length; // 20
 */
export function createRules(deps: RulesDeps): Rules {
  /** Runs the wrapper checks, then the library's own load; maps any throw. */
  function load(fen: Fen): { ok: true; chess: Chess } | { ok: false; error: RulesError } {
    try {
      const refused = runFenChecks(fen);
      if (refused) return { ok: false, error: refused };
      return { ok: true, chess: new Chess(fen) };
    } catch (err) {
      deps.log(`rules: internal error loading FEN "${fen}"`, err);
      return { ok: false, error: { code: 'fen-bad-placement', detail: 'library refused the FEN' } };
    }
  }

  function create(fen: Fen = START_FEN, opts: CreateOptions = DEFAULT_OPTIONS): R<Game> {
    const loaded = load(fen);
    if (!loaded.ok) return loaded;
    const chess = loaded.chess;
    const data: GameData = {
      startFen: fen,
      drawMode: opts.drawMode,
      chess,
      moves: [],
      positions: [chess.fen()],
      repetitions: new Map([[repetitionKey(chess), 1]]),
      halfMoveClock: Number(fen.split(' ')[4]),
      state: 'playing',
      result: undefined,
      resultSource: undefined,
    };
    return { ok: true, value: { [GAME_STATE]: data } };
  }

  function validateFen(fen: Fen): R<true> {
    const loaded = load(fen);
    return loaded.ok ? { ok: true, value: true } : loaded;
  }

  function legalMoves(game: Game, from?: Square): UciMove[] {
    try {
      const chess = game[GAME_STATE].chess;
      const moves = from === undefined ? chess.moves({ verbose: true }) : chess.moves({ verbose: true, square: from });
      return moves.map((m) => `${m.from}${m.to}${m.promotion ?? ''}`);
    } catch (err) {
      deps.log('rules: internal error listing legal moves', err);
      return [];
    }
  }

  function status(game: Game): GameStatus {
    const data = game[GAME_STATE];
    return { state: data.state, turn: data.chess.turn(), check: data.chess.inCheck() };
  }

  function fen(game: Game): Fen {
    return game[GAME_STATE].chess.fen();
  }

  return { create, validateFen, legalMoves, status, fen };
}
