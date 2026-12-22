// CR-005 Game end on the board (chess-rules story-005, ADR-0004 §4).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { Game, Rules } from '../../../src/foundation/rules';

const STALEMATE_MOVE_FEN = '7k/4Q3/6K1/8/8/8/8/8 w - - 0 1';
const KING_TAKES_QUEEN_FEN = '4k3/8/8/8/8/8/3q4/4K3 w - - 0 1';
const TWO_KNIGHTS_FEN = '4k3/8/8/8/8/8/8/1NN1K3 w - - 0 1';
const STALEMATE_START_FEN = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
const CHECKMATE_START_FEN = '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1';

function makeGame(fen?: string): { rules: Rules; game: Game } {
  const rules = createRules({ log: vi.fn() });
  const r = rules.create(fen);
  if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);
  return { rules, game: r.value };
}

function play(rules: Rules, game: Game, moves: string): void {
  for (const uci of moves.split(' ')) {
    const r = rules.apply(game, uci);
    if (!r.ok) throw new Error(`fixture move ${uci} refused: ${r.error.code}`);
  }
}

describe('checkmate (AC 10)', () => {
  it("fool's mate ends the game with Black winning by checkmate", () => {
    const { rules, game } = makeGame();
    play(rules, game, 'f2f3 e7e5 g2g4 d8h4');
    expect(rules.status(game)).toEqual({
      state: 'ended',
      turn: 'w',
      check: true,
      result: { winner: 'b', reason: 'checkmate', external: false },
    });
  });

  it('refuses the next move with game-over and leaves the position unchanged', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'f2f3 e7e5 g2g4 d8h4');
    const before = rules.fen(game);
    expect(rules.apply(game, 'a2a3')).toEqual({ ok: false, error: expect.objectContaining({ code: 'game-over' }) });
    expect(rules.fen(game)).toBe(before);
  });

  it('one undo returns to playing and clears the result', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'f2f3 e7e5 g2g4 d8h4');
    expect(rules.undo(game).ok).toBe(true);
    const s = rules.status(game);
    expect(s.state).toBe('playing');
    expect(s.result).toBeUndefined();
  });

  it('lets the undone game move again', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'f2f3 e7e5 g2g4 d8h4');
    rules.undo(game);
    expect(rules.apply(game, 'd8e7').ok).toBe(true);
  });
});

describe('stalemate (AC 11)', () => {
  it('e7f7 ends the game as a draw by stalemate', () => {
    const { rules, game } = makeGame(STALEMATE_MOVE_FEN);
    play(rules, game, 'e7f7');
    const s = rules.status(game);
    expect(s.state).toBe('ended');
    expect(s.result).toEqual({ winner: 'draw', reason: 'stalemate', external: false });
  });
});

describe('insufficient material (AC 12)', () => {
  it('king takes the last piece: K v K is a draw by insufficient-material', () => {
    const { rules, game } = makeGame(KING_TAKES_QUEEN_FEN);
    play(rules, game, 'e1d2');
    const s = rules.status(game);
    expect(s.state).toBe('ended');
    expect(s.result).toEqual({ winner: 'draw', reason: 'insufficient-material', external: false });
  });

  it('K + 2 knights v K keeps playing', () => {
    const { rules, game } = makeGame(TWO_KNIGHTS_FEN);
    play(rules, game, 'b1a3');
    expect(rules.status(game).state).toBe('playing');
  });

  it.each([
    ['K + knight v K', '4k3/8/8/8/8/8/8/1N2K3 w - - 0 1', true],
    ['K + bishop v K', '4k3/8/8/8/8/8/8/2B1K3 w - - 0 1', true],
    ['K + bishop v K + bishop, same colour (c1, f8 both dark)', '4kb2/8/8/8/8/8/8/2B1K3 w - - 0 1', true],
    ['K + bishop v K + bishop, opposite colours (c1 dark, c8 light)', '2b1k3/8/8/8/8/8/8/2B1K3 w - - 0 1', false],
    ['K + bishop v K + knight', '4kn2/8/8/8/8/8/8/2B1K3 w - - 0 1', false],
    ['K + pawn v K', '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', false],
    ['K + rook v K', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', false],
  ])('at creation: %s ends=%s', (_name, fen, ends) => {
    const { rules, game } = makeGame(fen);
    expect(rules.status(game).state).toBe(ends ? 'ended' : 'playing');
  });
});

describe('game end at creation (AC 35)', () => {
  it('a stalemate FEN enters ended as a draw, and undo is refused with undo-nothing', () => {
    const { rules, game } = makeGame(STALEMATE_START_FEN);
    expect(rules.status(game)).toEqual({
      state: 'ended',
      turn: 'b',
      check: false,
      result: { winner: 'draw', reason: 'stalemate', external: false },
    });
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-nothing' }) });
    expect(rules.status(game).state).toBe('ended');
  });

  it('a mate FEN enters ended with White winning by checkmate', () => {
    const { rules, game } = makeGame(CHECKMATE_START_FEN);
    const s = rules.status(game);
    expect(s.state).toBe('ended');
    expect(s.result).toEqual({ winner: 'w', reason: 'checkmate', external: false });
  });
});

describe('undo and refusal after a draw on the board (edge cases)', () => {
  it.each([
    ['stalemate', STALEMATE_MOVE_FEN, 'e7f7'],
    ['insufficient-material', KING_TAKES_QUEEN_FEN, 'e1d2'],
  ])('%s: the next move is refused with game-over, then one undo returns to playing', (_reason, fen, move) => {
    const { rules, game } = makeGame(fen);
    play(rules, game, move);
    const before = rules.fen(game);
    expect(rules.apply(game, 'h8g8')).toEqual({ ok: false, error: expect.objectContaining({ code: 'game-over' }) });
    expect(rules.fen(game)).toBe(before);
    expect(rules.undo(game).ok).toBe(true);
    expect(rules.status(game).state).toBe('playing');
    expect(rules.status(game).result).toBeUndefined();
    expect(rules.fen(game)).toBe(fen);
  });
});

describe('an ended game (edge cases)', () => {
  it('refuses a SAN conversion and a copy keeps the ended state', () => {
    const { rules, game } = makeGame(CHECKMATE_START_FEN);
    expect(rules.uciFromSan(game, 'Kg8')).toEqual({ ok: false, error: expect.objectContaining({ code: 'game-over' }) });
    expect(rules.status(rules.copy(game)).result?.reason).toBe('checkmate');
  });
});
