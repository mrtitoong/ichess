// CR-007 Draw edge cases (chess-rules story-007, ADR-0004 §2 and §4).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { DrawMode, Game, Rules } from '../../../src/foundation/rules';
// Test-only deep import: the wrapper state behind the opaque handle.
import { GAME_STATE } from '../../../src/foundation/rules/types';

const SHUFFLE = 'g1f3 g8f6 f3g1 f6g8';
const ROOK_FEN_100 = '4k3/8/8/8/8/8/8/R3K3 w - - 100 80';
const ROOK_FEN_150 = '4k3/8/8/8/8/8/8/R3K3 w - - 150 80';
const ROOK_FEN_92 = '4k3/8/8/8/8/8/8/R3K3 w - - 92 80';
const ROOK_SHUFFLE_92 = 'a1a2 e8d8 a2a1 d8e8 a1a2 e8d8 a2a1 d8e8';

function makeGame(drawMode: DrawMode, fen?: string): { rules: Rules; game: Game } {
  const rules = createRules({ log: vi.fn() });
  const r = rules.create(fen, { drawMode });
  if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);
  return { rules, game: r.value };
}

function play(rules: Rules, game: Game, moves: string): void {
  for (const uci of moves.split(' ')) {
    const r = rules.apply(game, uci);
    if (!r.ok) throw new Error(`fixture move ${uci} refused: ${r.error.code}`);
  }
}

const whiteClaim = (reason: 'threefold' | 'fifty-move') => ({ kind: 'claim', side: 'w', reason }) as const;

describe('a FEN that is already drawn at creation (AC 36)', () => {
  it('auto, half-move 100: the game is created ended as a draw by fifty-move', () => {
    const { rules, game } = makeGame('auto', ROOK_FEN_100);
    const s = rules.status(game);
    expect(s.state).toBe('ended');
    expect(s.result).toEqual({ winner: 'draw', reason: 'fifty-move', external: false });
  });

  it('fide, half-move 100: the game is playing and fifty-move is claimable for White', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_100);
    expect(rules.status(game)).toMatchObject({ state: 'playing', turn: 'w', drawClaimable: 'fifty-move' });
  });

  it('fide, half-move 150: the game is created ended as a draw by seventy-five-move', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_150);
    const s = rules.status(game);
    expect(s.state).toBe('ended');
    expect(s.result).toEqual({ winner: 'draw', reason: 'seventy-five-move', external: false });
  });

  it('a draw at creation has no move to undo: undo-nothing', () => {
    const { rules, game } = makeGame('auto', ROOK_FEN_100);
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-nothing' }) });
    expect(rules.status(game).state).toBe('ended');
  });
});

describe('two draw conditions on the same move (AC 41)', () => {
  it('auto: threefold wins over fifty-move', () => {
    const { rules, game } = makeGame('auto', ROOK_FEN_92);
    play(rules, game, ROOK_SHUFFLE_92);
    expect(rules.status(game).result).toEqual({ winner: 'draw', reason: 'threefold', external: false });
  });

  it('fide: the game keeps playing and a draw is claimable', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_92);
    play(rules, game, ROOK_SHUFFLE_92);
    const s = rules.status(game);
    expect(s.state).toBe('playing');
    // Both conditions hold; status names threefold (claimableDraw order), and a claim accepts either.
    expect(s.drawClaimable).toBe('threefold');
  });

  it('fide: White claims fifty-move and the game ends as a fifty-move draw', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_92);
    play(rules, game, ROOK_SHUFFLE_92);
    expect(rules.external(game, whiteClaim('fifty-move'))).toEqual({
      ok: true,
      value: { winner: 'draw', reason: 'fifty-move', external: true, by: 'w' },
    });
    expect(rules.status(game).state).toBe('ended');
  });

  it('fide, on another game with the same moves: White claims threefold and the game ends as a threefold draw', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_92);
    play(rules, game, ROOK_SHUFFLE_92);
    expect(rules.external(game, whiteClaim('threefold'))).toEqual({
      ok: true,
      value: { winner: 'draw', reason: 'threefold', external: true, by: 'w' },
    });
    expect(rules.status(game).state).toBe('ended');
  });
});

describe('undo after a draw (AC 29)', () => {
  it('a claimed threefold cannot be undone and the result is kept', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    rules.external(game, whiteClaim('threefold'));
    const before = rules.fen(game);
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-not-allowed' }) });
    expect(rules.status(game)).toMatchObject({ state: 'ended', result: { reason: 'threefold', external: true } });
    expect(rules.fen(game)).toBe(before);
  });

  it('an automatic fivefold can be undone back to playing', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE} ${SHUFFLE} ${SHUFFLE}`);
    expect(rules.status(game).result?.reason).toBe('fivefold');
    expect(rules.undo(game).ok).toBe(true);
    const s = rules.status(game);
    expect(s.state).toBe('playing');
    expect(s.result).toBeUndefined();
  });

  it('a claim at creation (no moves) is followed by undo-nothing, not undo-not-allowed', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_100);
    expect(rules.external(game, whiteClaim('fifty-move')).ok).toBe(true);
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-nothing' }) });
  });
});

describe('copy carries the repetition counters (AC 40)', () => {
  it('replaying the shuffle on a copy ends the copy by threefold while the original keeps playing', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, SHUFFLE);
    const before = rules.fen(game);
    const copy = rules.copy(game);
    play(rules, copy, SHUFFLE);
    expect(rules.status(copy).result).toEqual({ winner: 'draw', reason: 'threefold', external: false });
    expect(rules.status(game).state).toBe('playing');
    expect(rules.fen(game)).toBe(before);
  });

  it('one undo on that copy returns it to playing', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, SHUFFLE);
    const copy = rules.copy(game);
    play(rules, copy, SHUFFLE);
    expect(rules.undo(copy).ok).toBe(true);
    expect(rules.status(copy).state).toBe('playing');
  });

  it('moves on the copy do not count on the original: it ends threefold only on its own third occurrence', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, SHUFFLE);
    const copy = rules.copy(game);
    play(rules, copy, SHUFFLE);
    // Shared counters would end the original on the first of these moves.
    play(rules, game, 'g1f3 g8f6 f3g1');
    expect(rules.status(game).state).toBe('playing');
    play(rules, game, 'f6g8');
    expect(rules.status(game).result).toEqual({ winner: 'draw', reason: 'threefold', external: false });
  });

  it('a copy of a claimed game stays ended and refuses undo', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    rules.external(game, whiteClaim('threefold'));
    const copy = rules.copy(game);
    expect(rules.status(copy)).toMatchObject({ state: 'ended', result: { reason: 'threefold', external: true, by: 'w' } });
    expect(rules.undo(copy)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-not-allowed' }) });
  });

  it('a copy of an exercise game stays exercise with the same history', () => {
    const rules = createRules({ log: vi.fn() });
    const created = rules.create('8/8/8/p7/8/2p5/7p/R7 w - - 0 1', { drawMode: 'auto', freeMove: true });
    if (!created.ok) throw new Error(`fixture FEN refused: ${created.error.code}`);
    const game = created.value;
    play(rules, game, 'a1a5 a5h5');

    const copy = rules.copy(game);

    expect(rules.status(copy)).toEqual({ state: 'exercise', turn: 'w', check: false });
    expect(copy[GAME_STATE].moves).toEqual(game[GAME_STATE].moves);
    expect(copy[GAME_STATE].positions).toEqual(game[GAME_STATE].positions);
    expect(rules.fen(copy)).toBe(rules.fen(game));

    play(rules, copy, 'h5h2');
    expect(copy[GAME_STATE].moves.map((m) => m.uci)).toEqual(['a1a5', 'a5h5', 'h5h2']);
    expect(game[GAME_STATE].moves.map((m) => m.uci)).toEqual(['a1a5', 'a5h5']);
  });
});
