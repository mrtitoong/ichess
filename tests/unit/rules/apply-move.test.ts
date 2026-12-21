// CR-003 Applying moves (chess-rules story-003, ADR-0004 §2-3).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { Chess } from 'chess.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { Game, RejectCode, Rules } from '../../../src/foundation/rules';
// Test-only deep import: the wrapper state behind the opaque handle.
import { GAME_STATE } from '../../../src/foundation/rules/types';

const PROMOTION_FEN = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
const CASTLING_FEN = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
const EN_PASSANT_FEN = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2';
const BAD_SYNTAX = ['e2e4x', 'e2', 'e9e4', 'e7e8k', 'e7e8p', '0000', 'E2E4'] as const;

function makeGame(fen?: string): { rules: Rules; game: Game; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  const rules = createRules({ log });
  const r = rules.create(fen);
  if (!r.ok) throw new Error(`fixture FEN refused: ${r.error.code}`);
  return { rules, game: r.value, log };
}

/** Applies `uci`, expects refusal with `code`, and asserts the FEN did not change. */
function expectRefused(rules: Rules, game: Game, uci: string, code: RejectCode): void {
  const before = rules.fen(game);
  const r = rules.apply(game, uci);
  expect(r).toEqual({ ok: false, error: expect.objectContaining({ code }) });
  expect(rules.fen(game)).toBe(before);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('rules.apply: standard start (AC 5)', () => {
  it('e2e4 is accepted with UCI e2e4, SAN e4, no capture, no check, Black to move', () => {
    // Arrange
    const { rules, game, log } = makeGame();

    // Act
    const r = rules.apply(game, 'e2e4');

    // Assert
    expect(r).toEqual({
      ok: true,
      value: { uci: 'e2e4', san: 'e4', captured: undefined, check: false, castle: false, promotion: undefined },
    });
    expect(rules.status(game).turn).toBe('b');
    expect(log).not.toHaveBeenCalled();
  });

  it('e2e5 is refused move-illegal with the FEN unchanged', () => {
    // Arrange
    const { rules, game } = makeGame();

    // Act + Assert
    expectRefused(rules, game, 'e2e5', 'move-illegal');
  });

  it('e2e4q is refused move-illegal although the library would accept it', () => {
    // Arrange
    const { rules, game } = makeGame();

    // Act + Assert
    expectRefused(rules, game, 'e2e4q', 'move-illegal');
  });
});

describe('rules.apply: promotion (AC 6)', () => {
  it('a7a8 without a piece is refused move-promotion-missing with the FEN unchanged', () => {
    // Arrange
    const { rules, game } = makeGame(PROMOTION_FEN);

    // Act + Assert
    expectRefused(rules, game, 'a7a8', 'move-promotion-missing');
  });

  it('a7a8q gives SAN a8=Q+ with the promotion flag', () => {
    // Arrange
    const { rules, game } = makeGame(PROMOTION_FEN);

    // Act
    const r = rules.apply(game, 'a7a8q');

    // Assert
    expect(r).toEqual({ ok: true, value: expect.objectContaining({ san: 'a8=Q+', promotion: 'q', check: true }) });
  });

  it('a7a8n on a copy gives SAN a8=N, no check, and leaves the original unchanged', () => {
    // Arrange
    const { rules, game } = makeGame(PROMOTION_FEN);
    const trial = rules.copy(game);

    // Act
    const r = rules.apply(trial, 'a7a8n');

    // Assert
    expect(r).toEqual({ ok: true, value: expect.objectContaining({ san: 'a8=N', promotion: 'n', check: false }) });
    expect(rules.fen(game)).toBe(PROMOTION_FEN);
    expect(rules.apply(game, 'a7a8q').ok).toBe(true);
  });
});

describe('rules.apply: castling and en passant (AC 7)', () => {
  it('e1g1 gives SAN O-O with the castle flag', () => {
    // Arrange
    const { rules, game } = makeGame(CASTLING_FEN);

    // Act
    const r = rules.apply(game, 'e1g1');

    // Assert
    expect(r).toEqual({ ok: true, value: expect.objectContaining({ uci: 'e1g1', san: 'O-O', castle: true }) });
    expect(rules.fen(game).split(' ')[0]).toBe('r3k2r/8/8/8/8/8/8/R4RK1');
  });

  it('e1h1 (king takes rook) is refused move-illegal with the FEN unchanged', () => {
    // Arrange
    const { rules, game } = makeGame(CASTLING_FEN);

    // Act + Assert
    expectRefused(rules, game, 'e1h1', 'move-illegal');
  });

  it('E1G1 is refused move-bad-syntax with the FEN unchanged', () => {
    // Arrange
    const { rules, game } = makeGame(CASTLING_FEN);

    // Act + Assert
    expectRefused(rules, game, 'E1G1', 'move-bad-syntax');
  });

  it('e5d6 en passant removes the d5 pawn and reports a pawn captured', () => {
    // Arrange
    const { rules, game } = makeGame(EN_PASSANT_FEN);

    // Act
    const r = rules.apply(game, 'e5d6');

    // Assert
    expect(r).toEqual({ ok: true, value: expect.objectContaining({ san: 'exd6', captured: 'p' }) });
    expect(rules.fen(game).split(' ')[0]).toBe('4k3/8/3P4/8/8/8/8/4K3');
  });
});

describe('rules.apply: UCI syntax (AC 30)', () => {
  it.each(BAD_SYNTAX)('%s is refused move-bad-syntax before the library is asked', (uci) => {
    // Arrange
    const { rules, game, log } = makeGame();
    const libraryMoves = vi.spyOn(Chess.prototype, 'moves');
    const libraryMove = vi.spyOn(Chess.prototype, 'move');

    // Act + Assert
    expectRefused(rules, game, uci, 'move-bad-syntax');
    expect(libraryMoves).not.toHaveBeenCalled();
    expect(libraryMove).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});

describe('rules.apply: recorded state', () => {
  it('accepted moves record the canonical lan, positions, half-move clock and repetitions', () => {
    // Arrange
    const { rules, game } = makeGame();
    const data = game[GAME_STATE];

    // Act: knights out and back twice brings the start position back
    for (const uci of ['g1f3', 'g8f6', 'f3g1', 'f6g8']) rules.apply(game, uci);

    // Assert
    expect(data.moves.map((m) => m.uci)).toEqual(['g1f3', 'g8f6', 'f3g1', 'f6g8']);
    expect(data.positions).toHaveLength(5);
    expect(data.positions[4]).toBe(rules.fen(game));
    expect(data.halfMoveClock).toBe(4);
    expect(data.repetitions.get(rules.fen(game).split(' ').slice(0, 4).join(' '))).toBe(2);
  });

  it('a pawn move or capture resets the half-move clock', () => {
    // Arrange
    const { rules, game } = makeGame(EN_PASSANT_FEN);
    const data = game[GAME_STATE];
    rules.apply(game, 'e1f1');
    rules.apply(game, 'e8f8');

    // Act
    rules.apply(game, 'e5e6');

    // Assert
    expect(data.halfMoveClock).toBe(0);
  });

  it('a refused move records nothing', () => {
    // Arrange
    const { rules, game } = makeGame();
    const data = game[GAME_STATE];

    // Act
    rules.apply(game, 'e2e5');

    // Assert
    expect(data.moves).toEqual([]);
    expect(data.positions).toHaveLength(1);
    expect(data.halfMoveClock).toBe(0);
  });

  it('a copy shares no state with its original', () => {
    // Arrange
    const { rules, game } = makeGame();
    rules.apply(game, 'e2e4');

    // Act
    const trial = rules.copy(game);
    rules.apply(trial, 'e7e5');

    // Assert
    expect(rules.fen(trial)).not.toBe(rules.fen(game));
    expect(game[GAME_STATE].moves).toHaveLength(1);
    expect(trial[GAME_STATE].moves).toHaveLength(2);
    expect(game[GAME_STATE].repetitions).not.toBe(trial[GAME_STATE].repetitions);
  });
});
