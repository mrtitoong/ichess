// CR-011 free-move mode, edge cases (chess-rules story-011, GDD Core Rules
// 10-12, ADR-0004 §5 and §6). AC FEN strings are the GDD text, verbatim.
import { Chess } from 'chess.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { Game, PgnHeaders, RejectCode, Rules } from '../../../src/foundation/rules';
// Test-only deep import: the wrapper state behind the opaque handle.
import { GAME_STATE } from '../../../src/foundation/rules/types';

const BLOCKED_PAWNS_FEN = '8/8/8/8/8/p7/P7/8 w - - 0 1';
const ROOK_FEN = '8/8/8/p7/8/2p5/7p/R7 w - - 0 1';
const DOUBLE_PUSH_FEN = '8/8/8/8/4p3/8/2PP4/8 w - - 0 1';
const CLOCK_FEN = '8/8/8/8/8/8/8/R7 w - - 7 20';
const BLACK_PAWN_FEN = '8/8/8/8/8/8/p7/8 b - - 0 1';
const FREE = { drawMode: 'auto', freeMove: true } as const;
const HEADERS: PgnHeaders = { event: 'Lesson', date: '2026.12.24', white: 'An', black: '?' };

function makeGame(fen: string, freeMove = true): { rules: Rules; game: Game; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  const rules = createRules({ log });
  const r = rules.create(fen, freeMove ? FREE : undefined);
  if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);
  return { rules, game: r.value, log };
}

function play(rules: Rules, game: Game, moves: string): void {
  for (const uci of moves.split(' ')) {
    const r = rules.apply(game, uci);
    if (!r.ok) throw new Error(`fixture move ${uci} refused: ${r.error.code}`);
  }
}

const history = (game: Game): string[] => game[GAME_STATE].moves.map((m) => m.uci);

const refusal = (code: RejectCode) => ({ ok: false, error: expect.objectContaining({ code }) });

const boom = (): never => {
  throw new Error('boom');
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('free-move: no legal move (AC 25)', () => {
  it('blocked pawns list no legal move and the game stays an exercise', () => {
    const { rules, game, log } = makeGame(BLOCKED_PAWNS_FEN);

    expect(rules.legalMoves(game)).toEqual([]);

    expect(rules.status(game)).toEqual({ state: 'exercise', turn: 'w', check: false });
    expect(log).not.toHaveBeenCalled();
  });
});

describe('free-move: undo and export (AC 26)', () => {
  it('undo after two moves leaves a1a5 in the history', () => {
    const { rules, game, log } = makeGame(ROOK_FEN);
    play(rules, game, 'a1a5');
    const afterFirst = rules.fen(game);
    play(rules, game, 'a5h5');

    const r = rules.undo(game);

    expect(r).toEqual({ ok: true, value: true });
    expect(history(game)).toEqual(['a1a5']);
    expect(rules.fen(game)).toBe(afterFirst);
    expect(rules.status(game)).toEqual({ state: 'exercise', turn: 'w', check: false });
    expect(log).not.toHaveBeenCalled();
  });

  it('PGN and engine export are refused export-not-standard and FEN export works', () => {
    const { rules, game } = makeGame(ROOK_FEN);
    play(rules, game, 'a1a5 a5h5');
    rules.undo(game);

    expect(rules.pgn(game, HEADERS)).toEqual(refusal('export-not-standard'));
    expect(rules.engineExport(game)).toEqual(refusal('export-not-standard'));
    expect(rules.fen(game)).toBe('8/8/8/R7/8/2p5/7p/8 w - - 0 1');
  });

  it('undoing every move returns to the start and one more is refused undo-nothing', () => {
    const { rules, game } = makeGame(ROOK_FEN);
    play(rules, game, 'a1a5 a5h5 h5h2');

    for (let i = 0; i < 3; i++) expect(rules.undo(game)).toEqual({ ok: true, value: true });

    expect(rules.undo(game)).toEqual(refusal('undo-nothing'));
    expect(rules.fen(game)).toBe(ROOK_FEN);
    expect(history(game)).toEqual([]);
    expect(rules.pieceAt(game, 'a5')).toEqual({ color: 'b', type: 'p' });
    expect(rules.pieceAt(game, 'h2')).toEqual({ color: 'b', type: 'p' });
  });

  it('undo restores the position stack, repetition counts and half-move clock', () => {
    const { rules, game } = makeGame(CLOCK_FEN);
    play(rules, game, 'a1a2 a2a1 a1a2');
    const data = game[GAME_STATE];
    const before = { positions: data.positions.slice(0, -1), clock: data.halfMoveClock - 1 };

    rules.undo(game);

    expect(data.positions).toEqual(before.positions);
    expect(data.halfMoveClock).toBe(before.clock);
    // Start position twice (created, then a2a1), the a2 position once.
    expect([...data.repetitions.entries()].sort()).toEqual([
      ['8/8/8/8/8/8/8/R7 w - -', 2],
      ['8/8/8/8/8/8/R7/8 w - -', 1],
    ]);
  });

  it('undo of a Black promotion brings the pawn and the move number back', () => {
    const { rules, game } = makeGame(BLACK_PAWN_FEN);
    play(rules, game, 'a2a1q');

    rules.undo(game);

    expect(rules.fen(game)).toBe(BLACK_PAWN_FEN);
    expect(rules.pieceAt(game, 'a2')).toEqual({ color: 'b', type: 'p' });
    expect(rules.pieceAt(game, 'a1')).toBeNull();
  });

  it('a move can be played again after undo', () => {
    const { rules, game } = makeGame(ROOK_FEN);
    play(rules, game, 'a1a5 a5h5');
    rules.undo(game);

    play(rules, game, 'a5a8');

    expect(history(game)).toEqual(['a1a5', 'a5a8']);
  });

  it('undo on a copy of an exercise leaves the original unchanged', () => {
    const { rules, game } = makeGame(ROOK_FEN);
    play(rules, game, 'a1a5 a5h5');
    const before = rules.fen(game);
    const trial = rules.copy(game);

    expect(rules.undo(trial)).toEqual({ ok: true, value: true });

    expect(history(trial)).toEqual(['a1a5']);
    expect(history(game)).toEqual(['a1a5', 'a5h5']);
    expect(rules.fen(game)).toBe(before);
  });

  it('a library throw during undo is logged, refused and changes no wrapper state', () => {
    const { rules, game, log } = makeGame(ROOK_FEN);
    play(rules, game, 'a1a5');
    const positions = [...game[GAME_STATE].positions];
    vi.spyOn(Chess.prototype, 'load').mockImplementationOnce(boom);

    const r = rules.undo(game);

    expect(r).toEqual(refusal('undo-nothing'));
    expect(log).toHaveBeenCalledOnce();
    expect(history(game)).toEqual(['a1a5']);
    expect(game[GAME_STATE].positions).toEqual(positions);
    expect(rules.fen(game)).toBe(positions[1]);
  });
});

describe('free-move: two-square push beside an enemy pawn (AC 39)', () => {
  it('after d2d4 offers no en passant capture of the own pawn', () => {
    const { rules, game } = makeGame(DOUBLE_PUSH_FEN);

    play(rules, game, 'd2d4');

    expect(rules.fen(game).split(' ').slice(1, 4)).toEqual(['w', '-', '-']);
    expect([...rules.legalMoves(game)].sort()).toEqual(['c2c3', 'c2c4', 'd4d5']);
    expect(rules.apply(game, 'c2d3')).toEqual(refusal('move-illegal'));
    expect(rules.pieceAt(game, 'd4')).toEqual({ color: 'w', type: 'p' });
  });
});

describe('apply: a library failure after the move is recorded', () => {
  it('in a standard game takes the recorded move back and the move can be played again', () => {
    const { rules, game, log } = makeGame('4k3/8/8/8/8/8/8/R3K3 w - - 3 1', false);
    const data = game[GAME_STATE];
    const before = { fen: rules.fen(game), positions: [...data.positions], repetitions: [...data.repetitions], clock: data.halfMoveClock };
    // The game-end check runs after the move list and counters are updated.
    vi.spyOn(Chess.prototype, 'isStalemate').mockImplementationOnce(boom);

    const r = rules.apply(game, 'a1a2');

    expect(r).toEqual(refusal('move-illegal'));
    expect(log).toHaveBeenCalledOnce();
    expect(history(game)).toEqual([]);
    expect({ fen: rules.fen(game), positions: data.positions, repetitions: [...data.repetitions], clock: data.halfMoveClock }).toEqual(before);
    expect(rules.apply(game, 'a1a2').ok).toBe(true);
    expect(rules.undo(game)).toEqual({ ok: true, value: true });
  });
});

// Accepted limit: when the restore fails too, the library position is unknown
// (rules.fen may not match the history). Only the refusal, the logs and the
// wrapper history are guaranteed.
describe('apply: a second library failure while restoring the position', () => {
  it('in an exercise still returns the refusal and logs both failures', () => {
    const { rules, game, log } = makeGame(ROOK_FEN);
    // First load hands the turn back, second restores the last position.
    vi.spyOn(Chess.prototype, 'load').mockImplementationOnce(boom).mockImplementationOnce(boom);

    const r = rules.apply(game, 'a1a5');

    expect(r).toEqual(refusal('move-illegal'));
    expect(history(game)).toEqual([]);
    expect(log).toHaveBeenCalledTimes(2);
  });

  it('in a standard game still returns the refusal and logs both failures', () => {
    const { rules, game, log } = makeGame('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', false);
    // The first failure is after the move is made, the second in the undo.
    vi.spyOn(Chess.prototype, 'inCheck').mockImplementationOnce(boom);
    vi.spyOn(Chess.prototype, 'undo').mockImplementationOnce(boom);

    const r = rules.apply(game, 'a1a2');

    expect(r).toEqual(refusal('move-illegal'));
    expect(history(game)).toEqual([]);
    expect(log).toHaveBeenCalledTimes(2);
  });
});
