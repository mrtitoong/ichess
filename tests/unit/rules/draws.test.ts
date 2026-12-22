// CR-006 Draw rules in auto and fide modes (chess-rules story-006, ADR-0004 §4).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { DrawMode, Game, Rules } from '../../../src/foundation/rules';

const SHUFFLE = 'g1f3 g8f6 f3g1 f6g8';
const ROOK_FEN_99 = '4k3/8/8/8/8/8/8/R3K3 w - - 99 80';
const ROOK_FEN_149 = '4k3/8/8/8/8/8/8/R3K3 w - - 149 80';
const MATE_AT_149_FEN = 'k7/8/1K6/8/8/8/8/7R w - - 149 100';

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

describe('threefold in auto and fide (AC 13)', () => {
  it('auto: the start position reaching its 3rd occurrence ends the game as a draw by threefold', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    const s = rules.status(game);
    expect(s.state).toBe('ended');
    expect(s.result).toEqual({ winner: 'draw', reason: 'threefold', external: false });
    expect(s.drawClaimable).toBeUndefined();
  });

  it('auto: the 2nd occurrence does not end the game', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, SHUFFLE);
    expect(rules.status(game).state).toBe('playing');
  });

  it('fide: the game keeps playing and the draw is claimable for White', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    const s = rules.status(game);
    expect(s.state).toBe('playing');
    expect(s.turn).toBe('w');
    expect(s.drawClaimable).toBe('threefold');
  });

  it('fide: White claims threefold and the game ends as an external draw by White', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    expect(rules.external(game, whiteClaim('threefold'))).toEqual({
      ok: true,
      value: { winner: 'draw', reason: 'threefold', external: true, by: 'w' },
    });
    expect(rules.status(game).state).toBe('ended');
  });

  it('fide: playing e2e4 instead turns drawClaimable off and a later claim is refused with draw-not-claimable', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE} e2e4`);
    expect(rules.status(game).drawClaimable).toBeUndefined();
    play(rules, game, 'e7e5');
    expect(rules.external(game, whiteClaim('threefold'))).toEqual({ ok: false, error: expect.objectContaining({ code: 'draw-not-claimable' }) });
    expect(rules.status(game).state).toBe('playing');
  });
});

describe('fivefold in fide (AC 14)', () => {
  it('is only claimable at the 3rd and 4th occurrence and ends on its own at the 5th (after 16 half-moves)', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, SHUFFLE);
    expect(rules.status(game).drawClaimable).toBeUndefined(); // 2nd occurrence
    play(rules, game, SHUFFLE);
    expect(rules.status(game)).toMatchObject({ state: 'playing', drawClaimable: 'threefold' }); // 3rd
    play(rules, game, SHUFFLE);
    expect(rules.status(game)).toMatchObject({ state: 'playing', drawClaimable: 'threefold' }); // 4th
    play(rules, game, SHUFFLE);
    expect(rules.status(game)).toMatchObject({
      state: 'ended',
      result: { winner: 'draw', reason: 'fivefold', external: false },
    });
  });
});

describe('fifty-move and seventy-five-move (AC 15)', () => {
  it('auto: half-move 99 + a1a2 ends the game as a draw by fifty-move', () => {
    const { rules, game } = makeGame('auto', ROOK_FEN_99);
    play(rules, game, 'a1a2');
    expect(rules.status(game).result).toEqual({ winner: 'draw', reason: 'fifty-move', external: false });
  });

  it('fide: half-move 99 + a1a2 keeps playing with fifty-move claimable', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_99);
    play(rules, game, 'a1a2 e8d8');
    expect(rules.status(game)).toMatchObject({ state: 'playing', drawClaimable: 'fifty-move' });
  });

  it('fide: half-move 149 + a1a2 ends the game as a draw by seventy-five-move', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_149);
    play(rules, game, 'a1a2');
    expect(rules.status(game).result).toEqual({ winner: 'draw', reason: 'seventy-five-move', external: false });
  });

  it('a pawn move or a capture resets the half-move count', () => {
    const { rules, game } = makeGame('auto', '4k3/8/8/8/8/8/4P3/R3K3 w - - 99 80');
    play(rules, game, 'e2e4');
    expect(rules.status(game).state).toBe('playing');
  });
});

describe('checkmate beats a draw (AC 16)', () => {
  it('fide at half-move 149: h1h8 is checkmate, not seventy-five-move', () => {
    const { rules, game } = makeGame('fide', MATE_AT_149_FEN);
    play(rules, game, 'h1h8');
    expect(rules.status(game).result).toEqual({ winner: 'w', reason: 'checkmate', external: false });
  });
});

describe('claims (edge cases)', () => {
  it('drawClaimable belongs to the side to move: the other side is refused with draw-not-claimable', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    expect(rules.external(game, { kind: 'claim', side: 'b', reason: 'threefold' })).toEqual({
      ok: false,
      error: expect.objectContaining({ code: 'draw-not-claimable' }),
    });
  });

  it('a claim whose stated reason is false is refused even when the other draw is claimable', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    expect(rules.external(game, whiteClaim('fifty-move'))).toEqual({ ok: false, error: expect.objectContaining({ code: 'draw-not-claimable' }) });
  });

  it('auto has no claims: a claim in a playing game is refused with draw-not-claimable', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, SHUFFLE);
    expect(rules.external(game, whiteClaim('threefold'))).toEqual({ ok: false, error: expect.objectContaining({ code: 'draw-not-claimable' }) });
    expect(rules.status(game).state).toBe('playing');
  });

  it('an untyped claim with a reason outside ClaimReason is refused with draw-not-claimable', () => {
    const { rules, game } = makeGame('fide', ROOK_FEN_99);
    play(rules, game, 'a1a2 e8d8');
    const bogus = JSON.parse('{"kind":"claim","side":"w","reason":"fivefold"}') as Parameters<Rules['external']>[1];
    expect(rules.external(game, bogus)).toEqual({ ok: false, error: expect.objectContaining({ code: 'draw-not-claimable' }) });
    expect(rules.status(game).state).toBe('playing');
  });

  it('a claim on an ended game is refused with event-not-allowed', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    expect(rules.external(game, whiteClaim('threefold'))).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
  });

  it('after an accepted claim undo is refused with undo-not-allowed and the result is kept', () => {
    const { rules, game } = makeGame('fide');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    rules.external(game, whiteClaim('threefold'));
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-not-allowed' }) });
    expect(rules.status(game).result?.reason).toBe('threefold');
  });

  it('undo after an automatic draw returns to playing and the repetition count steps back', () => {
    const { rules, game } = makeGame('auto');
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    expect(rules.undo(game).ok).toBe(true);
    expect(rules.status(game).state).toBe('playing');
    play(rules, game, 'f6g8');
    expect(rules.status(game).result?.reason).toBe('threefold');
  });
});
