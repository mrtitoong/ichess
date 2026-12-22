// Game end on the board (GDD Core Rule 7; ADR-0004 §4; story 005).
// Order: checkmate, stalemate (both from the library), then insufficient
// material by the GDD's own set. The library's `isInsufficientMaterial`,
// `isDraw` and `isGameOver` are never read (control manifest, Foundation).
import type { Chess } from 'chess.js';
import type { GameResult } from './types';

/** Square colour as parity of file + rank (0 = dark, as a1; 1 = light). */
function squareColour(square: string): 0 | 1 {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  return ((file + rank) % 2) as 0 | 1;
}

/**
 * GDD insufficient-material set: K v K; K + one knight or bishop v K; only
 * kings and bishops with every bishop on one square colour.
 *
 * @example
 * isInsufficientMaterial(new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1')); // true
 * isInsufficientMaterial(new Chess('4k3/8/8/8/8/8/8/1NN1K3 w - - 0 1')); // false
 */
export function isInsufficientMaterial(chess: Chess): boolean {
  const others: { type: string; square: string }[] = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell !== null && cell.type !== 'k') others.push({ type: cell.type, square: cell.square });
    }
  }
  if (others.length === 0) return true;
  if (others.length === 1) return others[0]!.type === 'n' || others[0]!.type === 'b';
  if (others.some((p) => p.type !== 'b')) return false;
  const colour = squareColour(others[0]!.square);
  return others.every((p) => squareColour(p.square) === colour);
}

/**
 * The board result of the library's current position, or `undefined` while
 * the game goes on. Board results are not external, so undo clears them.
 *
 * @example
 * detectBoardEnd(chess); // { winner: 'b', reason: 'checkmate', external: false } after fool's mate
 */
export function detectBoardEnd(chess: Chess): GameResult | undefined {
  if (chess.isCheckmate()) {
    // The side to move is mated, so the other side wins.
    return { winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'checkmate', external: false };
  }
  if (chess.isStalemate()) return { winner: 'draw', reason: 'stalemate', external: false };
  if (isInsufficientMaterial(chess)) return { winner: 'draw', reason: 'insufficient-material', external: false };
  return undefined;
}
