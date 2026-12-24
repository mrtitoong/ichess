// CR-010 free-move mode, creation and moves (chess-rules story-010, GDD Core
// Rules 10-12, ADR-0004 §3 and §5). AC FEN strings are the GDD text, verbatim.
import { Chess } from 'chess.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { Game, RejectCode, Rules } from '../../../src/foundation/rules';
// Test-only deep import: the wrapper state behind the opaque handle.
import { GAME_STATE } from '../../../src/foundation/rules/types';

const ROOK_FEN = '8/8/8/p7/8/2p5/7p/R7 w - - 0 1';
const KING_VS_ROOK_FEN = '8/8/8/8/8/8/1r6/K7 w - - 0 1';
const BLACK_PAWN_FEN = '8/8/8/8/8/8/p7/8 b - - 0 1';
const DOUBLE_PUSH_FEN = '8/8/8/8/4p3/8/3P4/8 w - - 0 1';
const PROMOTIONS = ['a2a1q', 'a2a1r', 'a2a1b', 'a2a1n'] as const;
const FREE = { drawMode: 'auto', freeMove: true } as const;

function makeRules(): { rules: Rules; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  return { rules: createRules({ log }), log };
}

function makeExercise(fen: string): { rules: Rules; game: Game; log: ReturnType<typeof vi.fn> } {
  const { rules, log } = makeRules();
  const r = rules.create(fen, FREE);
  if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);
  return { rules, game: r.value, log };
}

function play(rules: Rules, game: Game, moves: string): void {
  for (const uci of moves.split(' ')) {
    const r = rules.apply(game, uci);
    if (!r.ok) throw new Error(`fixture move ${uci} refused: ${r.error.code}`);
  }
}

const refusal = (code: RejectCode) => ({ ok: false, error: expect.objectContaining({ code }) });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('free-move: the learner moves again and again (AC 22)', () => {
  it('accepts a1a5 a5h5 h5h2, keeps White to move and records only those moves', () => {
    const { rules, game, log } = makeExercise(ROOK_FEN);

    for (const uci of ['a1a5', 'a5h5', 'h5h2']) {
      expect(rules.apply(game, uci).ok).toBe(true);
      expect(rules.status(game)).toEqual({ state: 'exercise', turn: 'w', check: false });
    }

    expect(game[GAME_STATE].moves.map((m) => m.uci)).toEqual(['a1a5', 'a5h5', 'h5h2']);
    expect(game[GAME_STATE].result).toBeUndefined();
    expect(log).not.toHaveBeenCalled();
  });

  it('keeps the SAN and capture flag of every move in wrapper state', () => {
    const { rules, game } = makeExercise(ROOK_FEN);

    play(rules, game, 'a1a5 a5h5 h5h2');

    expect(game[GAME_STATE].moves.map((m) => [m.san, m.captured, m.check])).toEqual([
      ['Rxa5', 'p', false],
      ['Rh5', undefined, false],
      ['Rxh2', 'p', false],
    ]);
    expect(game[GAME_STATE].positions).toHaveLength(4);
    expect(game[GAME_STATE].positions[3]).toBe(rules.fen(game));
  });

  it('a two-square pawn push leaves the learner to move with castling and en passant cleared', () => {
    const { rules, game } = makeExercise(DOUBLE_PUSH_FEN);

    play(rules, game, 'd2d4');

    expect(rules.fen(game)).toBe('8/8/8/8/3Pp3/8/8/8 w - - 0 1');
  });

  it('capturing the last enemy piece does not end the game', () => {
    const { rules, game } = makeExercise('8/8/8/p7/8/8/8/R7 w - - 0 1');

    play(rules, game, 'a1a5');

    expect(rules.status(game)).toEqual({ state: 'exercise', turn: 'w', check: false });
    expect(rules.legalMoves(game).length).toBeGreaterThan(0);
  });

  it('repeating a position past every draw limit does not end a fide or auto exercise', () => {
    for (const drawMode of ['auto', 'fide'] as const) {
      const { rules } = makeRules();
      const r = rules.create('8/8/8/8/8/8/8/R7 w - - 150 80', { drawMode, freeMove: true });
      if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);

      play(rules, r.value, 'a1a2 a2a1 a1a2 a2a1 a1a2 a2a1 a1a2 a2a1 a1a2 a2a1');

      expect(rules.status(r.value)).toEqual({ state: 'exercise', turn: 'w', check: false });
    }
  });

  it('a refused move records nothing', () => {
    const { rules, game } = makeExercise(ROOK_FEN);

    expect(rules.apply(game, 'a1a8x')).toEqual(refusal('move-bad-syntax'));
    expect(rules.apply(game, 'a1b2')).toEqual(refusal('move-illegal'));

    expect(game[GAME_STATE].moves).toEqual([]);
    expect(rules.fen(game)).toBe(ROOK_FEN);
  });

  it('toSan and uciFromSan answer for the learner after a move', () => {
    const { rules, game } = makeExercise(ROOK_FEN);
    play(rules, game, 'a1a5');

    expect(rules.toSan(game, 'a5h5')).toEqual({ ok: true, value: 'Rh5' });
    expect(rules.uciFromSan(game, 'Rh5')).toEqual({ ok: true, value: 'a5h5' });
    expect(rules.pieceAt(game, 'a5')).toEqual({ color: 'w', type: 'r' });
  });

  it('a library throw while handing the turn back refuses the move and leaves the position', () => {
    const { rules, game, log } = makeExercise(ROOK_FEN);
    vi.spyOn(Chess.prototype, 'load').mockImplementationOnce(() => {
      throw new Error('boom');
    });

    const r = rules.apply(game, 'a1a5');

    expect(r).toEqual(refusal('move-illegal'));
    expect(rules.fen(game)).toBe(ROOK_FEN);
    expect(game[GAME_STATE].moves).toEqual([]);
    expect(log).toHaveBeenCalledOnce();
    expect(rules.apply(game, 'a1a5').ok).toBe(true);
  });
});

describe('free-move: refused positions (AC 23)', () => {
  it.each<[string, RejectCode]>([
    ['4k3/8/8/8/8/8/8/R7 w - - 0 1', 'free-opponent-king'],
    ['8/8/8/8/8/8/8/R3K3 w Q - 0 1', 'free-castling-or-ep'],
    ['8/8/8/8/8/8/r7/K7 w - - 0 1', 'free-king-attacked'],
  ])('%s is refused %s', (fen, code) => {
    const { rules, log } = makeRules();

    expect(rules.create(fen, FREE)).toEqual(refusal(code));
    expect(log).not.toHaveBeenCalled();
  });

  it.each<[string, RejectCode]>([
    ['8/8/8/8/8/8/8/R7 w - -', 'fen-fields'],
    ['8/8/8/8/8/8/8/R8 w - - 0 1', 'fen-bad-placement'],
    ['4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'fen-king-count'],
    ['8/8/8/8/8/8/8/KK6 w - - 0 1', 'fen-king-count'],
    ['4k3/8/8/8/8/8/8/P7 w Q - x 1', 'fen-pawn-on-back-rank'],
    ['4k3/8/8/8/8/8/8/R7 w Q - 0 0', 'fen-bad-counters'],
    ['4k3/8/8/8/8/8/8/R7 w Q e6 0 1', 'free-opponent-king'],
    ['8/8/8/8/8/8/8/R7 w - e6 0 1', 'free-castling-or-ep'],
    ['8/8/8/8/8/8/r7/K7 w K - 0 1', 'free-castling-or-ep'],
    ['k7/R7/8/8/8/8/8/8 b - - 0 1', 'free-king-attacked'],
  ])('the first failing check names the code: %s is %s', (fen, code) => {
    const { rules } = makeRules();

    expect(rules.create(fen, FREE)).toEqual(refusal(code));
  });

  it('a library throw while loading is refused and logged, not thrown', () => {
    const { rules, log } = makeRules();
    vi.spyOn(Chess.prototype, 'load').mockImplementation(() => {
      throw new Error('boom');
    });

    expect(rules.create(ROOK_FEN, FREE)).toEqual(refusal('fen-bad-placement'));
    expect(log).toHaveBeenCalledOnce();
  });
});

describe('free-move: the learner king (AC 24)', () => {
  it('a1a2 into the rook line is refused move-illegal', () => {
    const { rules, game } = makeExercise(KING_VS_ROOK_FEN);

    expect(rules.apply(game, 'a1a2')).toEqual(refusal('move-illegal'));
    expect(rules.fen(game)).toBe(KING_VS_ROOK_FEN);
  });

  it('a1b2 capturing the rook is accepted', () => {
    const { rules, game } = makeExercise(KING_VS_ROOK_FEN);

    const r = rules.apply(game, 'a1b2');

    expect(r).toEqual({ ok: true, value: expect.objectContaining({ san: 'Kxb2', captured: 'r' }) });
    expect(rules.status(game)).toEqual({ state: 'exercise', turn: 'w', check: false });
  });
});

describe('free-move: a Black learner (AC 32)', () => {
  it('a pawn on a2 has exactly the four promotions', () => {
    const { rules, game } = makeExercise(BLACK_PAWN_FEN);

    expect([...rules.legalMoves(game)].sort()).toEqual([...PROMOTIONS].sort());
  });

  it.each(PROMOTIONS)('after %s Black is still to move', (uci) => {
    const { rules, game } = makeExercise(BLACK_PAWN_FEN);

    expect(rules.apply(game, uci).ok).toBe(true);

    expect(rules.status(game)).toEqual({ state: 'exercise', turn: 'b', check: false });
    expect(rules.pieceAt(game, 'a1')).toEqual({ color: 'b', type: uci.slice(4) });
  });

  it('a White king with Black to move is refused free-opponent-king', () => {
    const { rules } = makeRules();

    expect(rules.create('8/8/8/8/8/8/8/R3K3 b - - 0 1', FREE)).toEqual(refusal('free-opponent-king'));
  });
});
