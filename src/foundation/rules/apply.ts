// Applying a UCI move (GDD Core Rules 2 and 8; ADR-0004 §2-3; story 003).
// Checks run in the GDD table order: `game-over`, UCI syntax, then an exact
// match with the `lan` of a legal move the library generates. chess.js 1.4.0
// accepts a spurious promotion piece (`e2e4q` -> `e4`) and picks nothing when
// one is missing, so its `move()` is never the legality test. In a `free-move`
// exercise the turn is handed back to the learner after each move (story 010).
import { Chess, type Move } from 'chess.js';
import type { Fen, Square, UciMove } from '../shared-types';
import { detectDrawEnd, repetitionKey } from './draws';
import { handBackToLearner, loadExercise, loadPosition } from './free-move';
import { detectBoardEnd } from './game-end';
import type { AppliedMove, GameData, R, RulesDeps } from './types';

/**
 * The one accepted UCI spelling (GDD Core Rule 8): lowercase from- and
 * to-square, optional promotion piece. `0000`, uppercase and `k`/`p`
 * promotions fail it.
 */
export const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

/**
 * A fresh library instance at `startFen` with `moves` played on it, so its
 * history holds the whole game. With `exercise` true the turn is handed back to
 * the learner after every move, which leaves the library without history. The
 * moves must already have been accepted; a library throw is left to the caller.
 *
 * @example
 * replayMoves(data.startFen, data.moves).fen(); // the game's current FEN
 */
export function replayMoves(startFen: Fen, moves: readonly AppliedMove[], exercise = false): Chess {
  const chess = exercise ? loadExercise(startFen) : new Chess(startFen);
  const learner = chess.turn();
  for (const m of moves) {
    const promotion = m.uci.slice(4);
    chess.move({ from: m.uci.slice(0, 2) as Square, to: m.uci.slice(2, 4) as Square, ...(promotion === '' ? {} : { promotion }) });
    if (exercise) handBackToLearner(chess, learner);
  }
  return chess;
}

/**
 * Checks `uci` against the game and, when it is legal, applies it to `data`:
 * the library position, the move list, the position stack, the half-move
 * clock and the repetition counter. A refusal leaves `data` untouched. A board
 * game end (checkmate, stalemate, insufficient material) sets `state` and `result`.
 * An exercise game has no game end, and the learner is to move again afterwards.
 *
 * @example
 * const r = applyMove(game[GAME_STATE], 'e2e4', deps.log);
 * if (r.ok) r.value.san; // 'e4'
 * applyMove(game[GAME_STATE], 'a7a8', deps.log); // { ok: false, error: { code: 'move-promotion-missing', ... } } when a7 promotes
 */
export function applyMove(data: GameData, uci: UciMove, log: RulesDeps['log']): R<AppliedMove> {
  if (data.state === 'ended') return { ok: false, error: { code: 'game-over', detail: `move "${uci}" sent to an ended game` } };
  if (!UCI_MOVE.test(uci)) return { ok: false, error: { code: 'move-bad-syntax', detail: `"${uci}" is not a UCI move` } };

  const chess = data.chess;
  const exercise = data.state === 'exercise';
  const plies = data.moves.length;
  let moved = false;
  try {
    const legal = chess.moves({ verbose: true });
    const match = legal.find((m) => m.lan === uci);
    if (match === undefined) {
      const promotes = legal.some((m) => m.promotion !== undefined && `${m.from}${m.to}` === uci);
      return promotes
        ? { ok: false, error: { code: 'move-promotion-missing', detail: `"${uci}" promotes but names no piece` } }
        : { ok: false, error: { code: 'move-illegal', detail: `"${uci}" is not legal here` } };
    }

    const mover = chess.turn();
    chess.move({ from: match.from, to: match.to, ...(match.promotion === undefined ? {} : { promotion: match.promotion }) });
    moved = true;
    if (exercise) handBackToLearner(chess, mover);
    const applied = recordMove(data, match);
    markGameEnd(data);
    return { ok: true, value: applied };
  } catch (err) {
    log(`rules: internal error applying move "${uci}"`, err);
    if (data.moves.length > plies) popMove(data);
    if (moved) restoreLibrary(data, uci, log);
    return { ok: false, error: { code: 'move-illegal', detail: 'library refused the move' } };
  }
}

/**
 * Takes a failed move back in the library. An exercise has no library history
 * to undo, so the last position is reloaded. A second library failure is
 * logged; the library position is then unknown.
 */
function restoreLibrary(data: GameData, uci: UciMove, log: RulesDeps['log']): void {
  try {
    if (data.state === 'exercise') loadPosition(data.chess, data.positions[data.positions.length - 1]!);
    else data.chess.undo();
  } catch (err) {
    log(`rules: internal error restoring the position after move "${uci}"`, err);
  }
}

/**
 * Records a move the library has just made: the move list, position stack,
 * repetition counter and half-move clock. Every library call comes before the
 * first change, so a throw records nothing.
 */
function recordMove(data: GameData, match: Move): AppliedMove {
  const chess = data.chess;
  const applied: AppliedMove = {
    uci: match.lan,
    san: match.san,
    captured: match.captured,
    check: chess.inCheck(),
    castle: match.isKingsideCastle() || match.isQueensideCastle(),
    promotion: match.promotion,
  };
  const key = repetitionKey(chess);
  const fen = chess.fen();
  data.moves.push(applied);
  data.positions.push(fen);
  data.repetitions.set(key, (data.repetitions.get(key) ?? 0) + 1);
  data.halfMoveClock = match.piece === 'p' || match.captured !== undefined ? 0 : data.halfMoveClock + 1;
  return applied;
}

/**
 * Removes the last recorded move from wrapper state: the move list, position
 * stack, repetition counter and half-move clock. Needs at least one recorded
 * move. The library position is the caller's to restore.
 *
 * @example
 * popMove(data); // data.positions ends with the position before the last move
 */
export function popMove(data: GameData): void {
  const undoneFen = data.positions.pop() as Fen;
  data.moves.pop();
  const key = undoneFen.split(' ').slice(0, 4).join(' ');
  const count = (data.repetitions.get(key) ?? 0) - 1;
  if (count > 0) data.repetitions.set(key, count);
  else data.repetitions.delete(key);
  data.halfMoveClock = Number((data.positions[data.positions.length - 1] as Fen).split(' ')[4]);
}

/** Sets the game to `ended` when the position is a board end: checkmate, stalemate, insufficient material, then the draw mode's automatic draws. An exercise never ends (GDD Core Rule 12). */
export function markGameEnd(data: GameData): void {
  if (data.state === 'exercise') return;
  const result = detectBoardEnd(data.chess) ?? detectDrawEnd(data);
  if (result === undefined) return;
  data.state = 'ended';
  data.result = result;
  data.resultSource = 'board';
}
