// CR-004 Queries, copy, undo and SAN/UCI (chess-rules story-004, ADR-0004).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { describe, expect, it, vi } from 'vitest';
import { createRules, START_FEN } from '../../../src/foundation/rules';
import type { Game, Rules } from '../../../src/foundation/rules';
// Test-only deep import: the wrapper state behind the opaque handle.
import { GAME_STATE } from '../../../src/foundation/rules/types';

const PIECES_FEN = '4k3/8/8/3n4/8/2N2B2/8/4K3 w - - 0 1';
const TWO_KNIGHTS_FEN = '4k3/8/8/8/8/8/8/1N1NK3 w - - 0 1';
const CAPTURE_FEN = '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1';
const PROMOTION_FEN = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
const CLOCK_FEN = '4k3/8/8/8/8/8/8/R3K3 w - - 7 20';

function makeGame(fen?: string): { rules: Rules; game: Game; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  const rules = createRules({ log });
  const r = rules.create(fen);
  if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);
  return { rules, game: r.value, log };
}

function play(rules: Rules, game: Game, ...moves: string[]): void {
  for (const m of moves) {
    const r = rules.apply(game, m);
    if (!r.ok) throw new Error(`fixture move ${m} refused: ${r.error.code}`);
  }
}

describe('rules queries (AC 8)', () => {
  it('reports the piece on d5 as a black knight', () => {
    const { rules, game } = makeGame(PIECES_FEN);
    expect(rules.pieceAt(game, 'd5')).toEqual({ color: 'b', type: 'n' });
  });

  it('reports an empty square as null', () => {
    const { rules, game } = makeGame(PIECES_FEN);
    expect(rules.pieceAt(game, 'a4')).toBeNull();
  });

  it('lists exactly g1f3 and g1h3 from g1 in the start position', () => {
    const { rules, game } = makeGame();
    expect([...rules.legalMoves(game, 'g1')].sort()).toEqual(['g1f3', 'g1h3']);
  });
});

describe('rules.copy and rules.undo (AC 9)', () => {
  it('leaves the original FEN unchanged when the copy moves, then undoes to start and refuses a third undo', () => {
    // Arrange
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4', 'e7e5');
    const before = rules.fen(game);
    // Act: the copy moves
    const trial = rules.copy(game);
    play(rules, trial, 'g1f3');
    // Assert
    expect(rules.fen(game)).toBe(before);
    expect(rules.fen(trial)).not.toBe(before);
    // Act: undo twice on the original
    expect(rules.undo(game).ok).toBe(true);
    expect(rules.undo(game).ok).toBe(true);
    expect(rules.fen(game)).toBe(START_FEN);
    // Act: third undo
    const third = rules.undo(game);
    expect(third).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-nothing' }) });
    expect(rules.fen(game)).toBe(START_FEN);
  });

  it('is deep: moving or undoing the copy never changes the original history', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4', 'e7e5');
    const trial = rules.copy(game);
    play(rules, trial, 'g1f3');
    rules.undo(trial);
    rules.undo(trial);
    expect(game[GAME_STATE].moves).toHaveLength(2);
    expect(game[GAME_STATE].positions).toHaveLength(3);
    expect(trial[GAME_STATE].moves).toHaveLength(1);
    expect(trial[GAME_STATE].moves).not.toBe(game[GAME_STATE].moves);
    expect(trial[GAME_STATE].repetitions).not.toBe(game[GAME_STATE].repetitions);
  });

  it('lets a copy of a copy undo back through the whole inherited history', () => {
    const { rules, game } = makeGame();
    play(rules, game, 'e2e4', 'e7e5');
    const trial = rules.copy(rules.copy(game));
    rules.undo(trial);
    rules.undo(trial);
    expect(rules.fen(trial)).toBe(START_FEN);
  });

  it('restores the captured pawn after undoing a capture', () => {
    const { rules, game } = makeGame(CAPTURE_FEN);
    const before = rules.fen(game);
    play(rules, game, 'e4d5');
    expect(rules.pieceAt(game, 'd5')).toEqual({ color: 'w', type: 'p' });
    rules.undo(game);
    expect(rules.fen(game)).toBe(before);
    expect(rules.pieceAt(game, 'd5')).toEqual({ color: 'b', type: 'p' });
  });

  it('restores the pawn after undoing a promotion', () => {
    const { rules, game } = makeGame(PROMOTION_FEN);
    const before = rules.fen(game);
    play(rules, game, 'a7a8q');
    expect(rules.pieceAt(game, 'a8')).toEqual({ color: 'w', type: 'q' });
    rules.undo(game);
    expect(rules.fen(game)).toBe(before);
    expect(rules.pieceAt(game, 'a7')).toEqual({ color: 'w', type: 'p' });
  });

  it('restores the half-move clock and repetition counts', () => {
    const { rules, game } = makeGame(CLOCK_FEN);
    play(rules, game, 'a1a2');
    expect(game[GAME_STATE].halfMoveClock).toBe(8);
    const afterKey = rules.fen(game).split(' ').slice(0, 4).join(' ');
    expect(game[GAME_STATE].repetitions.get(afterKey)).toBe(1);
    rules.undo(game);
    expect(game[GAME_STATE].halfMoveClock).toBe(7);
    expect(game[GAME_STATE].repetitions.has(afterKey)).toBe(false);
  });

  it('refuses undo on a fresh game with undo-nothing and changes nothing', () => {
    const { rules, game, log } = makeGame();
    expect(rules.undo(game)).toEqual({ ok: false, error: expect.objectContaining({ code: 'undo-nothing' }) });
    expect(rules.fen(game)).toBe(START_FEN);
    expect(log).not.toHaveBeenCalled();
  });
});

describe('rules SAN and UCI (AC 20)', () => {
  it('converts b1c3 to Nbc3 (disambiguated)', () => {
    const { rules, game } = makeGame(TWO_KNIGHTS_FEN);
    expect(rules.toSan(game, 'b1c3')).toEqual({ ok: true, value: 'Nbc3' });
  });

  it('converts Ndc3 to d1c3', () => {
    const { rules, game } = makeGame(TWO_KNIGHTS_FEN);
    expect(rules.uciFromSan(game, 'Ndc3')).toEqual({ ok: true, value: 'd1c3' });
  });

  it('refuses an ambiguous SAN, an empty SAN, an illegal UCI and a bad-syntax UCI without changing the game', () => {
    const { rules, game } = makeGame(TWO_KNIGHTS_FEN);
    const before = rules.fen(game);
    expect(rules.uciFromSan(game, 'Nc3')).toEqual({ ok: false, error: expect.objectContaining({ code: 'move-illegal' }) });
    expect(rules.uciFromSan(game, '  ')).toEqual({ ok: false, error: expect.objectContaining({ code: 'move-bad-syntax' }) });
    expect(rules.toSan(game, 'b1b5')).toEqual({ ok: false, error: expect.objectContaining({ code: 'move-illegal' }) });
    expect(rules.toSan(game, 'B1C3')).toEqual({ ok: false, error: expect.objectContaining({ code: 'move-bad-syntax' }) });
    expect(rules.fen(game)).toBe(before);
  });

  it('accepts SAN with a check mark and reports promotion-missing for a bare promotion UCI', () => {
    const { rules, game } = makeGame(PROMOTION_FEN);
    expect(rules.uciFromSan(game, 'a8=Q+')).toEqual({ ok: true, value: 'a7a8q' });
    expect(rules.toSan(game, 'a7a8')).toEqual({ ok: false, error: expect.objectContaining({ code: 'move-promotion-missing' }) });
    expect(rules.toSan(game, 'a7a8q')).toEqual({ ok: true, value: 'a8=Q+' });
  });

  it('refuses toSan and uciFromSan with game-over on an ended game', () => {
    const { rules, game } = makeGame(TWO_KNIGHTS_FEN);
    // Nothing ends a game yet (story 005), so the state is set through the handle.
    game[GAME_STATE].state = 'ended';
    expect(rules.toSan(game, 'b1c3')).toEqual({ ok: false, error: expect.objectContaining({ code: 'game-over' }) });
    expect(rules.uciFromSan(game, 'Ndc3')).toEqual({ ok: false, error: expect.objectContaining({ code: 'game-over' }) });
  });
});
