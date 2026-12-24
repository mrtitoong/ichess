// CR-008 External events (chess-rules story-008, GDD Core Rule 7, ADR-0004 §3 and §4).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { ExternalEvent, Game, Rules } from '../../../src/foundation/rules';

const KING_ROOK_FEN = '4k3/8/8/8/8/8/8/R3K3 w - - 0 1';
const KING_KNIGHT_FEN = '4k3/8/8/8/8/8/8/1N2K3 w - - 0 1';
const KING_KNIGHT_VS_PAWN_FEN = '4k3/p7/8/8/8/8/8/1N2K3 w - - 0 1';
const KING_BISHOP_EACH_FEN = '2b1k3/8/8/8/8/8/8/2B1K3 w - - 0 1';
const FOOLS_MATE = 'f2f3 e7e5 g2g4 d8h4';
const SHUFFLE = 'g1f3 g8f6 f3g1 f6g8';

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

const timeout = (side: 'w' | 'b'): ExternalEvent => ({ kind: 'timeout', side });
const resign = (side: 'w' | 'b'): ExternalEvent => ({ kind: 'resign', side });

describe('timeout with a side that cannot mate (AC 17)', () => {
  it('White runs out against a lone Black king: draw timeout-vs-insufficient', () => {
    const { rules, game } = makeGame(KING_ROOK_FEN);
    expect(rules.external(game, timeout('w'))).toEqual({
      ok: true,
      value: { winner: 'draw', reason: 'timeout-vs-insufficient', external: true, by: 'w' },
    });
  });

  it('Black runs out against king and rook: White wins on timeout', () => {
    const { rules, game } = makeGame(KING_ROOK_FEN);
    expect(rules.external(game, timeout('b'))).toEqual({
      ok: true,
      value: { winner: 'w', reason: 'timeout', external: true, by: 'b' },
    });
  });

  it('White runs out with a bishop on each side: Black wins on timeout', () => {
    const { rules, game } = makeGame(KING_BISHOP_EACH_FEN);
    expect(rules.external(game, timeout('w'))).toEqual({
      ok: true,
      value: { winner: 'b', reason: 'timeout', external: true, by: 'w' },
    });
  });

  it('the accepted timeout ends the game', () => {
    const { rules, game } = makeGame(KING_ROOK_FEN);
    rules.external(game, timeout('b'));
    expect(rules.status(game)).toMatchObject({ state: 'ended', result: { winner: 'w', reason: 'timeout' } });
  });
});

describe('timeout against a lone knight (AC 18)', () => {
  it('Black runs out with a pawn left: White wins on timeout', () => {
    const { rules, game } = makeGame(KING_KNIGHT_VS_PAWN_FEN);
    expect(rules.external(game, timeout('b'))).toEqual({
      ok: true,
      value: { winner: 'w', reason: 'timeout', external: true, by: 'b' },
    });
  });

  it('a bishop against a bishop is outside the reduced set: the side out of time loses', () => {
    const { rules, game } = makeGame(KING_BISHOP_EACH_FEN);
    expect(rules.external(game, timeout('b'))).toEqual({
      ok: true,
      value: { winner: 'w', reason: 'timeout', external: true, by: 'b' },
    });
  });

  // GDD AC 18's first clause (king + knight vs lone king, Black out of time -> draw)
  // cannot be reached: that position is already an insufficient-material draw, so
  // create() returns it ended and the timeout is refused. The timeout draw's rule (b)
  // is coded as the GDD words it but no playing game can reach it. Owner decision
  // 2026-12-22: code it, record it, leave AC 18 for a later GDD pass.
  it('king and knight against a lone king is already drawn at creation, so a timeout there is event-not-allowed (rule (b) unreachable)', () => {
    const { rules, game } = makeGame(KING_KNIGHT_FEN);
    expect(rules.status(game).result).toMatchObject({ winner: 'draw', reason: 'insufficient-material' });
    expect(rules.external(game, timeout('b'))).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
  });
});

describe('resign and agreement (AC 19)', () => {
  it('Black resigns: White wins by resign', () => {
    const { rules, game } = makeGame();
    expect(rules.external(game, resign('b'))).toEqual({
      ok: true,
      value: { winner: 'w', reason: 'resign', external: true, by: 'b' },
    });
  });

  it('the side to move may resign, and so may the other side', () => {
    const { rules, game } = makeGame();
    expect(rules.external(game, resign('w'))).toMatchObject({ ok: true, value: { winner: 'b', reason: 'resign', by: 'w' } });
  });

  it('undo after a resignation is refused with undo-not-allowed and the result is kept', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4 e7e5');
    rules.external(game, resign('b'));
    const before = rules.fen(game);
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-not-allowed' }) });
    expect(rules.status(game)).toMatchObject({ state: 'ended', result: { winner: 'w', reason: 'resign' } });
    expect(rules.fen(game)).toBe(before);
  });

  it('agreement ends the game as a draw with no sender, and cannot be undone', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    const r = rules.external(game, { kind: 'agreement' });
    expect(r).toEqual({ ok: true, value: { winner: 'draw', reason: 'agreement', external: true } });
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-not-allowed' }) });
  });

  it('the draw mode cannot change mid-game: Rules has no method that sets it (draw-mode-locked cannot occur, ADR-0004 §3)', () => {
    const { rules } = makeGame();
    expect(Object.keys(rules).sort()).toEqual(
      ['apply', 'copy', 'create', 'engineExport', 'external', 'fen', 'legalMoves', 'pgn', 'pieceAt', 'status', 'toSan', 'uciFromSan', 'undo', 'validateFen'],
    );
  });
});

describe('events sent to a game that is not playing (AC 34)', () => {
  it('a checkmated game refuses resign and timeout with event-not-allowed and keeps its result', () => {
    const { rules, game } = makeGame();
    play(rules, game, FOOLS_MATE);
    const result = rules.status(game).result;
    for (const ev of [resign('w'), timeout('w'), resign('b'), timeout('b'), { kind: 'agreement' } as const]) {
      expect(rules.external(game, ev)).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
    }
    expect(rules.status(game).result).toEqual(result);
  });

  it('a game already ended by resign refuses a second event', () => {
    const { rules, game } = makeGame();
    rules.external(game, resign('b'));
    expect(rules.external(game, timeout('w'))).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
    expect(rules.status(game).result).toMatchObject({ winner: 'w', reason: 'resign' });
  });

  it('an agreement into a game already drawn by a claim is refused', () => {
    const rules = createRules({ log: vi.fn() });
    const created = rules.create(undefined, { drawMode: 'fide' });
    if (!created.ok) throw new Error('fixture');
    const game = created.value;
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    rules.external(game, { kind: 'claim', side: 'w', reason: 'threefold' });
    expect(rules.external(game, { kind: 'agreement' })).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
  });

  it('an event kind the module does not know is refused with event-not-allowed, state unchanged', () => {
    const { rules, game } = makeGame();
    const unknown = { kind: 'abandon', side: 'w' } as unknown as ExternalEvent;
    expect(rules.external(game, unknown)).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
    expect(rules.status(game).state).toBe('playing');
  });

  it.each([
    { kind: 'resign' },
    { kind: 'resign', side: 'white' },
    { kind: 'timeout' },
    { kind: 'timeout', side: 'x' },
  ])('an event with a missing or unknown side is refused with event-not-allowed, state unchanged: %o', (raw) => {
    const { rules, game } = makeGame();
    expect(rules.external(game, raw as unknown as ExternalEvent)).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
    expect(rules.status(game).state).toBe('playing');
  });

  it.each([resign('w'), timeout('w')])('a free-move exercise refuses an event with event-not-allowed: %o', (event) => {
    const rules = createRules({ log: vi.fn() });
    const created = rules.create('8/8/8/p7/8/2p5/7p/R7 w - - 0 1', { drawMode: 'auto', freeMove: true });
    if (!created.ok) throw new Error(`fixture FEN refused: ${created.error.code}`);

    const r = rules.external(created.value, event);

    expect(r).toEqual({ ok: false, error: expect.objectContaining({ code: 'event-not-allowed' }) });
    expect(rules.status(created.value)).toEqual({ state: 'exercise', turn: 'w', check: false });
  });
});
