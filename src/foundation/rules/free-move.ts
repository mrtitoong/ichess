// Library handling for `free-move` exercises (GDD Core Rules 10-12; ADR-0004
// §3 and §5; story 010). The position has no opponent king, so chess.js 1.4.0
// loads it with `skipValidation`, and the wrapper hands the turn back to the
// learner after every move. `load` clears the library's history, so SAN,
// history, undo and copy come from wrapper state only. The FEN checks are in
// fen-checks.ts. These functions do not catch: library exceptions are left to
// the caller.
import { Chess } from 'chess.js';
import type { Fen } from '../shared-types';
import type { Side } from './types';

/**
 * Loads an exercise position into `chess`, without the library's validation.
 * Clears the library's history. The FEN must already have passed the wrapper's
 * checks.
 *
 * @example
 * loadPosition(chess, data.positions[data.positions.length - 1]!); // back to the last accepted position
 */
export function loadPosition(chess: Chess, fen: Fen): void {
  chess.load(fen, { skipValidation: true });
}

/**
 * A fresh library instance holding an exercise position.
 *
 * @example
 * loadExercise('8/8/8/8/8/8/1r6/K7 w - - 0 1').turn(); // 'w'
 */
export function loadExercise(fen: Fen): Chess {
  return new Chess(fen, { skipValidation: true });
}

/**
 * Rewrites the position after a learner move so the learner is to move again,
 * with castling and en passant `-`. A two-square pawn push would otherwise
 * leave an en passant square the library reads as the learner's own capture.
 * The counters stay as the library printed them.
 *
 * @example
 * // after d2d4 the library has '8/8/8/8/3Pp3/8/8/8 b - d3 0 1'
 * handBackToLearner(chess, 'w'); // '8/8/8/8/3Pp3/8/8/8 w - - 0 1'
 */
export function handBackToLearner(chess: Chess, learner: Side): void {
  const [placement, , , , halfMove, fullMove] = chess.fen().split(' ');
  loadPosition(chess, `${placement} ${learner} - - ${halfMove} ${fullMove}`);
}
