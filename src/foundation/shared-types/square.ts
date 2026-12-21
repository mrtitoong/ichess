// Board coordinates shared by every layer (ADR-0001 §1). Types only.

/** A board file, `a` (queenside) to `h` (kingside). */
export type File = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h';

/** A board rank, `1` (White's back rank) to `8` (Black's back rank). */
export type Rank = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';

/**
 * One of the 64 squares in algebraic notation, the same string form chess.js uses.
 *
 * @example
 * const start: Square = 'e2';
 * // const bad: Square = 'i9'; // compile error
 */
export type Square = `${File}${Rank}`;
