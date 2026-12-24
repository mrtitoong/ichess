// CR-009 FEN, PGN and engine export (chess-rules story-009, GDD Core Rule 9, ADR-0004 §6).
// FEN and PGN strings are the GDD Acceptance Criteria text, verbatim.
// loadPgn is used here only to re-read what rules wrote; rules never reads it.
import { Chess } from 'chess.js';
import { describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { Game, PgnHeaders, Rules } from '../../../src/foundation/rules';
import { GAME_STATE } from '../../../src/foundation/rules/types';

const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const PROMOTION_FEN = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
const PROMOTED_FEN = 'Q3k3/8/8/8/8/8/8/4K3 b - - 0 1';
const LATE_CLOCK_FEN = '4k3/8/8/8/8/8/8/R3K3 w - - 40 60';
const FOOLS_MATE = 'f2f3 e7e5 g2g4 d8h4';
const SHUFFLE = 'g1f3 g8f6 f3g1 f6g8';
const HEADERS: PgnHeaders = { event: 'Club night', date: '2026.12.22', white: 'An', black: 'Binh' };

function makeGame(fen?: string, drawMode: 'auto' | 'fide' = 'auto'): { rules: Rules; game: Game } {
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

function pgnOf(rules: Rules, game: Game, headers: PgnHeaders = HEADERS): string {
  const r = rules.pgn(game, headers);
  if (!r.ok) throw new Error(`pgn refused: ${r.error.code}`);
  return r.value;
}

function reread(pgn: string): Chess {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return chess;
}

describe('FEN and PGN of a standard game (AC 21)', () => {
  it('prints the exact FEN after e2e4', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    expect(rules.fen(game)).toBe(AFTER_E4_FEN);
  });

  it("writes fool's mate with the caller's headers, Result 0-1 and the movetext", () => {
    const { rules, game } = makeGame();
    play(rules, game, FOOLS_MATE);
    const pgn = pgnOf(rules, game);
    for (const tag of ['[Event "Club night"]', '[Date "2026.12.22"]', '[White "An"]', '[Black "Binh"]', '[Result "0-1"]']) {
      expect(pgn).toContain(tag);
    }
    expect(pgn).toContain('1. f3 e5 2. g4 Qh4# 0-1');
    expect(pgn).not.toContain('[SetUp');
    expect(pgn).not.toContain('[FEN');
  });

  it('re-reads to the same final FEN', () => {
    const { rules, game } = makeGame();
    play(rules, game, FOOLS_MATE);
    expect(reread(pgnOf(rules, game)).fen()).toBe(rules.fen(game));
  });

  it('writes * for a game still being played', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    const pgn = pgnOf(rules, game);
    expect(pgn).toContain('[Result "*"]');
    expect(pgn.endsWith('1. e4 *')).toBe(true);
  });

  it.each([
    { winner: '1-0', event: { kind: 'resign', side: 'b' } },
    { winner: '1/2-1/2', event: { kind: 'agreement' } },
  ] as const)('writes $winner when an outside event ends the game', ({ winner, event }) => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    rules.external(game, event);
    const pgn = pgnOf(rules, game);
    expect(pgn).toContain(`[Result "${winner}"]`);
    expect(pgn.endsWith(`1. e4 ${winner}`)).toBe(true);
  });

  it('keeps the unknown markers for empty header values', () => {
    const { rules, game } = makeGame();
    const pgn = pgnOf(rules, game, { event: '', date: '', white: '', black: '' });
    for (const tag of ['[Event "?"]', '[Date "????.??.??"]', '[White "?"]', '[Black "?"]']) {
      expect(pgn).toContain(tag);
    }
  });

  it('turns a double quote in a header into an apostrophe so the PGN still reads back', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    const pgn = pgnOf(rules, game, { ...HEADERS, white: 'An "Rook" Le' });
    expect(pgn).toContain(`[White "An 'Rook' Le"]`);
    expect(reread(pgn).fen()).toBe(rules.fen(game));
  });

  it('leaves the game unchanged, so it can still be played and undone', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    pgnOf(rules, game);
    expect(rules.fen(game)).toBe(AFTER_E4_FEN);
    expect(rules.undo(game)).toEqual({ ok: true, value: true });
  });
});

describe('PGN from a non-standard start (AC 33)', () => {
  it('carries SetUp and FEN headers and re-reads to the promoted position', () => {
    const { rules, game } = makeGame(PROMOTION_FEN);
    play(rules, game, 'a7a8q');
    const pgn = pgnOf(rules, game);
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toContain(`[FEN "${PROMOTION_FEN}"]`);
    expect(reread(pgn).fen()).toBe(PROMOTED_FEN);
  });

  it('carries SetUp and FEN headers before any move is made', () => {
    const { rules, game } = makeGame(PROMOTION_FEN);
    const pgn = pgnOf(rules, game);
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toContain(`[FEN "${PROMOTION_FEN}"]`);
  });
});

describe('PGN replay and faults (ADR-0004 §6)', () => {
  it('starts from a fresh library game each time: headers of one export do not leak into the next', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4');
    pgnOf(rules, game);
    const second = pgnOf(rules, game, { event: '', date: '', white: '', black: '' });
    expect(second).toContain('[White "?"]');
    expect(second).not.toContain('An');
  });

  it('replays an underpromotion as the piece that was chosen, in the PGN and in a copy', () => {
    const { rules, game } = makeGame(PROMOTION_FEN);
    play(rules, game, 'a7a8n');
    const pgn = pgnOf(rules, game);
    expect(pgn).toContain('1. a8=N');
    expect(reread(pgn).fen()).toBe(rules.fen(game));
    expect(rules.fen(rules.copy(game))).toBe(rules.fen(game));
  });

  it('logs a library throw and refuses with export-not-standard instead of throwing', () => {
    const log = vi.fn();
    const rules = createRules({ log });
    const created = rules.create();
    if (!created.ok) throw new Error('fixture');
    const game = created.value;
    play(rules, game, 'e2e4');
    // Not reachable through Rules: a stored move the library cannot replay.
    game[GAME_STATE].moves[0] = { ...game[GAME_STATE].moves[0]!, uci: 'e2e5' as never };
    expect(rules.pgn(game, HEADERS)).toEqual({ ok: false, error: expect.objectContaining({ code: 'export-not-standard' }) });
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('refuses a non-standard start when the library leaves out SetUp and FEN', () => {
    const { rules, game } = makeGame(PROMOTION_FEN);
    const spy = vi.spyOn(Chess.prototype, 'getHeaders').mockReturnValue({});
    try {
      expect(rules.pgn(game, HEADERS)).toEqual({ ok: false, error: expect.objectContaining({ code: 'export-not-standard' }) });
    } finally {
      spy.mockRestore();
    }
  });
});

describe('engine export (AC 38)', () => {
  it('gives the position after the last pawn move and the moves since', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4 e7e5');
    const base = rules.fen(game);
    play(rules, game, 'g1f3');
    expect(rules.engineExport(game)).toEqual({ ok: true, value: { fen: base, moves: ['g1f3'] } });
  });

  it('gives all 8 knight moves of the fide shuffle from the start position', () => {
    const { rules, game } = makeGame(undefined, 'fide');
    const start = rules.fen(game);
    play(rules, game, `${SHUFFLE} ${SHUFFLE}`);
    expect(rules.engineExport(game)).toEqual({ ok: true, value: { fen: start, moves: `${SHUFFLE} ${SHUFFLE}`.split(' ') } });
  });

  it('gives the current position and no moves right after a capture', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4 d7d5 e4d5');
    expect(rules.engineExport(game)).toEqual({ ok: true, value: { fen: rules.fen(game), moves: [] } });
  });

  it('gives the start position when the start FEN already has a half-move count', () => {
    const { rules, game } = makeGame(LATE_CLOCK_FEN);
    play(rules, game, 'a1a2 e8d8');
    expect(rules.engineExport(game)).toEqual({ ok: true, value: { fen: LATE_CLOCK_FEN, moves: ['a1a2', 'e8d8'] } });
  });

  it('follows an undo back across a pawn move', () => {
    const { rules, game } = makeGame();
    const start = rules.fen(game);
    play(rules, game, 'g1f3 g8f6 e2e4');
    rules.undo(game);
    expect(rules.engineExport(game)).toEqual({ ok: true, value: { fen: start, moves: ['g1f3', 'g8f6'] } });
  });
});

describe('exercise games (AC 42)', () => {
  // The state is set by hand here: this covers the guard of both exports on its
  // own. The test below uses a real free-move game.
  it('both exports refuse a game in the exercise state with export-not-standard', () => {
    const { rules, game } = makeGame();
    game[GAME_STATE].state = 'exercise';
    const refused = { ok: false, error: expect.objectContaining({ code: 'export-not-standard' }) };
    expect(rules.engineExport(game)).toEqual(refused);
    expect(rules.pgn(game, HEADERS)).toEqual(refused);
  });

  it('a free-move exercise after a1a5 refuses the engine export with export-not-standard', () => {
    const rules = createRules({ log: vi.fn() });
    const created = rules.create('8/8/8/p7/8/2p5/7p/R7 w - - 0 1', { drawMode: 'auto', freeMove: true });
    if (!created.ok) throw new Error(`fixture FEN refused: ${created.error.code}`);
    play(rules, created.value, 'a1a5');

    expect(rules.engineExport(created.value)).toEqual({ ok: false, error: expect.objectContaining({ code: 'export-not-standard' }) });
  });
});
