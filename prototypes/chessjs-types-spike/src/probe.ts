// PROTOTYPE - NOT FOR PRODUCTION. Uses every chess.js member ADR-0004 lists, so tsc must resolve real types.
import { Chess, type Move, type Square } from 'chess.js';
const g = new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1', { skipValidation: true });
g.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { skipValidation: true });
const sq: Square = 'e2';
const moves: Move[] = g.moves({ square: sq, verbose: true });
const m: Move = g.move({ from: 'e2', to: 'e4' });
const san: string = m.san;
const undone: Move | null = g.undo();
const flags: boolean[] = [g.inCheck(), g.isCheckmate(), g.isStalemate()];
g.setHeader('Event', 'spike');
const text: string = g.pgn() + g.fen();
// Negative control: this line must fail type-checking when NEGATIVE=1 is set (see README).
// @ts-expect-error  a number is not a Square
const bad: Square = 42;
export const out = { moves: moves.length, san, undone: undone?.san, flags, text: text.length, bad };
