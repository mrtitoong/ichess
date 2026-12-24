// The rules wrapper over chess.js 1.4.0 (ADR-0004; TR-chess-rules-001).
// chess.js is used only for legal moves, applying moves, inCheck,
// isCheckmate, isStalemate, FEN, SAN and PGN text. The wrapper owns every
// other piece of game state and never lets a library exception escape.
import { Chess } from 'chess.js';
import type { Fen, Square, UciMove } from '../shared-types';
import { applyMove, markGameEnd, replayMoves, UCI_MOVE } from './apply';
import { claimableDraw, repetitionKey } from './draws';
import { exportForEngine, exportPgn } from './exports';
import { handleExternal } from './external';
import { runFenChecks, runFreeMoveChecks } from './fen-checks';
import { loadExercise } from './free-move';
import { GAME_STATE } from './types';
import type { AppliedMove, CreateOptions, EngineExport, ExternalEvent, Game, GameData, GameResult, GameStatus, PgnHeaders, PieceOnSquare, R, Rules, RulesDeps, RulesError } from './types';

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
  function load(fen: Fen, freeMove: boolean): { ok: true; chess: Chess } | { ok: false; error: RulesError } {
    try {
      const refused = freeMove ? runFreeMoveChecks(fen) : runFenChecks(fen);
      if (refused) return { ok: false, error: refused };
      return { ok: true, chess: freeMove ? loadExercise(fen) : new Chess(fen) };
    } catch (err) {
      deps.log(`rules: internal error loading FEN "${fen}"`, err);
      return { ok: false, error: { code: 'fen-bad-placement', detail: 'library refused the FEN' } };
    }
  }

  function create(fen: Fen = START_FEN, opts: CreateOptions = DEFAULT_OPTIONS): R<Game> {
    const freeMove = opts.freeMove === true;
    const loaded = load(fen, freeMove);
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
      state: freeMove ? 'exercise' : 'playing',
      result: undefined,
      resultSource: undefined,
    };
    markGameEnd(data);
    return { ok: true, value: { [GAME_STATE]: data } };
  }

  function validateFen(fen: Fen): R<true> {
    const loaded = load(fen, false);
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
    const base = { state: data.state, turn: data.chess.turn(), check: data.chess.inCheck() };
    const withResult = data.result === undefined ? base : { ...base, result: data.result };
    const claimable = claimableDraw(data);
    return claimable === undefined ? withResult : { ...withResult, drawClaimable: claimable };
  }

  function fen(game: Game): Fen {
    return game[GAME_STATE].chess.fen();
  }

  function apply(game: Game, uci: UciMove): R<AppliedMove> {
    return applyMove(game[GAME_STATE], uci, deps.log);
  }

  /**
   * Replays the move list on a fresh library instance (so the copy of a
   * standard game has the library history undo needs; an exercise has none) and
   * copies the wrapper state. The moves were
   * accepted once, so a throw here breaks a wrapper invariant: it is logged
   * and rethrown as a wrapper error, not the library's.
   */
  function copy(game: Game): Game {
    const src = game[GAME_STATE];
    try {
      const chess = replayMoves(src.startFen, src.moves, src.state === 'exercise');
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

  function pieceAt(game: Game, sq: Square): PieceOnSquare | null {
    try {
      const p = game[GAME_STATE].chess.get(sq);
      return p === undefined ? null : { color: p.color, type: p.type };
    } catch (err) {
      deps.log(`rules: internal error reading square "${sq}"`, err);
      return null;
    }
  }

  /** Pops the last move; restores position stack, repetition count, clock and library position. */
  function undo(game: Game): R<true> {
    const data = game[GAME_STATE];
    if (data.moves.length === 0) return { ok: false, error: { code: 'undo-nothing', detail: 'no move to undo' } };
    if (data.resultSource === 'external') return { ok: false, error: { code: 'undo-not-allowed', detail: 'an external result cannot be undone' } };
    try {
      // A null return means the library history and the wrapper move list
      // disagree (a broken invariant): refuse rather than drift apart.
      if (data.chess.undo() === null) throw new Error('library history is empty');
    } catch (err) {
      deps.log('rules: internal error undoing a move', err);
      return { ok: false, error: { code: 'undo-nothing', detail: 'library could not undo' } };
    }
    const undoneFen = data.positions.pop() as Fen;
    data.moves.pop();
    const key = undoneFen.split(' ').slice(0, 4).join(' ');
    const count = (data.repetitions.get(key) ?? 0) - 1;
    if (count > 0) data.repetitions.set(key, count);
    else data.repetitions.delete(key);
    data.halfMoveClock = Number((data.positions[data.positions.length - 1] as Fen).split(' ')[4]);
    // A board end is a property of the position, so stepping back clears it.
    if (data.resultSource === 'board') {
      data.state = 'playing';
      data.result = undefined;
      data.resultSource = undefined;
    }
    return { ok: true, value: true };
  }

  /** Finds the legal move whose `lan` is `uci`, or the refusal the apply checks would give. */
  function findLegal(game: Game, uci: UciMove): R<{ san: string }> {
    if (game[GAME_STATE].state === 'ended') return { ok: false, error: { code: 'game-over', detail: `"${uci}" asked of an ended game` } };
    if (!UCI_MOVE.test(uci)) return { ok: false, error: { code: 'move-bad-syntax', detail: `"${uci}" is not a UCI move` } };
    try {
      const legal = game[GAME_STATE].chess.moves({ verbose: true });
      const match = legal.find((m) => m.lan === uci);
      if (match !== undefined) return { ok: true, value: { san: match.san } };
      const promotes = legal.some((m) => m.promotion !== undefined && `${m.from}${m.to}` === uci);
      return { ok: false, error: { code: promotes ? 'move-promotion-missing' : 'move-illegal', detail: `"${uci}" is not a legal move here` } };
    } catch (err) {
      deps.log(`rules: internal error converting "${uci}" to SAN`, err);
      return { ok: false, error: { code: 'move-illegal', detail: 'library refused the move' } };
    }
  }

  function toSan(game: Game, uci: UciMove): R<string> {
    const r = findLegal(game, uci);
    return r.ok ? { ok: true, value: r.value.san } : r;
  }

  /** Check and annotation marks never decide which move SAN names. */
  const stripMarks = (san: string): string => san.replace(/[+#!?]+$/, '');

  function uciFromSan(game: Game, san: string): R<UciMove> {
    if (game[GAME_STATE].state === 'ended') return { ok: false, error: { code: 'game-over', detail: `"${san}" asked of an ended game` } };
    const wanted = stripMarks(san.trim());
    if (wanted === '') return { ok: false, error: { code: 'move-bad-syntax', detail: 'empty SAN' } };
    try {
      const match = game[GAME_STATE].chess.moves({ verbose: true }).find((m) => stripMarks(m.san) === wanted);
      if (match === undefined) return { ok: false, error: { code: 'move-illegal', detail: `"${san}" names no legal move here` } };
      return { ok: true, value: match.lan };
    } catch (err) {
      deps.log(`rules: internal error converting SAN "${san}"`, err);
      return { ok: false, error: { code: 'move-illegal', detail: 'library refused the SAN' } };
    }
  }

  function external(game: Game, ev: ExternalEvent): R<GameResult> {
    return handleExternal(game[GAME_STATE], ev);
  }

  function pgn(game: Game, headers: PgnHeaders): R<string> {
    return exportPgn(game[GAME_STATE], headers, deps.log);
  }

  function engineExport(game: Game): R<EngineExport> {
    return exportForEngine(game[GAME_STATE]);
  }

  return { create, validateFen, legalMoves, status, fen, apply, copy, pieceAt, undo, toSan, uciFromSan, external, pgn, engineExport };
}
