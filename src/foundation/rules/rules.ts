// The rules wrapper over chess.js 1.4.0 (ADR-0004; TR-chess-rules-001).
// chess.js is used only for legal moves, applying moves, inCheck,
// isCheckmate, isStalemate, FEN, SAN and PGN text. The wrapper owns every
// other piece of game state and never lets a library exception escape.
import { Chess } from 'chess.js';
import type { Fen, Square, UciMove } from '../shared-types';
import { applyMove, repetitionKey } from './apply';
import { runFenChecks } from './fen-checks';
import { GAME_STATE } from './types';
import type { AppliedMove, CreateOptions, Game, GameData, GameStatus, R, Rules, RulesDeps, RulesError } from './types';

/** The standard starting position. */
export const START_FEN: Fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const DEFAULT_OPTIONS: CreateOptions = { drawMode: 'auto' };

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

  function apply(game: Game, uci: UciMove): R<AppliedMove> {
    return applyMove(game[GAME_STATE], uci, deps.log);
  }

  /**
   * Replays the move list on a fresh library instance (so the copy's library
   * history supports undo) and copies the wrapper state. The moves were
   * accepted once, so a throw here breaks a wrapper invariant: it is logged
   * and rethrown as a wrapper error, not the library's.
   */
  function copy(game: Game): Game {
    const src = game[GAME_STATE];
    try {
      const chess = new Chess(src.startFen);
      for (const m of src.moves) {
        const promotion = m.uci.slice(4);
        chess.move({ from: m.uci.slice(0, 2) as Square, to: m.uci.slice(2, 4) as Square, ...(promotion === '' ? {} : { promotion }) });
      }
      const data: GameData = {
        startFen: src.startFen,
        drawMode: src.drawMode,
        chess,
        moves: src.moves.map((m) => ({ ...m })),
        positions: [...src.positions],
        repetitions: new Map(src.repetitions),
        halfMoveClock: src.halfMoveClock,
        state: src.state,
        result: src.result === undefined ? undefined : { ...src.result },
        resultSource: src.resultSource,
      };
      return { [GAME_STATE]: data };
    } catch (err) {
      deps.log('rules: internal error copying a game', err);
      throw new Error('rules: copy could not replay an accepted move list');
    }
  }

  return { create, validateFen, legalMoves, status, fen, apply, copy };
}
