// Text forms every system exchanges with rules (ADR-0001 §1, TR-chess-rules-001).
// Types only.

/**
 * A position in Forsyth-Edwards Notation: six space-separated fields.
 *
 * @example
 * const start: Fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
 */
export type Fen = string;

/**
 * A move in UCI form: lowercase from-square, to-square and optional promotion
 * piece (`e2e4`, `e7e8q`). Castling is the king's move (`e1g1`).
 *
 * @example
 * const move: UciMove = 'g1f3';
 */
export type UciMove = string;
