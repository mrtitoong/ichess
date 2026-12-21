// CR-001 Create game + FEN checks (chess-rules story-001, ADR-0004 §1-3).
// FEN strings are the GDD Acceptance Criteria text, verbatim.
import { Chess } from 'chess.js';
import { describe, expect, it, vi } from 'vitest';
import { createRules, START_FEN } from '../../../src/foundation/rules';
import type { Rules } from '../../../src/foundation/rules';

function makeRules(): { rules: Rules; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  return { rules: createRules({ log }), log };
}

describe('rules.create: standard start (AC 1)', () => {
  it('no FEN gives the standard position, White to move, 20 legal moves, playing', () => {
    // Arrange
    const { rules, log } = makeRules();

    // Act
    const r = rules.create();

    // Assert
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(rules.fen(r.value)).toBe(START_FEN);
    expect(rules.status(r.value)).toEqual({ state: 'playing', turn: 'w', check: false });
    expect(rules.legalMoves(r.value)).toHaveLength(20);
    expect(log).not.toHaveBeenCalled();
  });

  it('legal moves from one square are UCI strings for that square only', () => {
    // Arrange
    const { rules } = makeRules();
    const r = rules.create();
    if (!r.ok) throw new Error('standard start refused');

    // Act
    const moves = rules.legalMoves(r.value, 'e2');

    // Assert
    expect([...moves].sort()).toEqual(['e2e3', 'e2e4']);
  });
});

describe('rules.create: refused FENs create no game', () => {
  it('kingside right with h1 empty is refused fen-castling-mismatch (AC 2)', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.create('4k3/8/8/8/8/8/8/R3K1R1 w KQ - 0 1');

    // Assert
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ code: 'fen-castling-mismatch' }) });
    expect('value' in r).toBe(false);
  });

  it('castling right with the king off its home square is refused fen-castling-mismatch', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.create('4k3/8/8/8/8/8/8/R2K3R w KQ - 0 1');

    // Assert
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ code: 'fen-castling-mismatch' }) });
  });

  it('black in check with White to move is refused fen-side-not-to-move-in-check (AC 3)', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.create('4k3/8/8/8/8/8/8/4R1K1 w - - 0 1');

    // Assert
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ code: 'fen-side-not-to-move-in-check' }) });
  });

  it.each([
    ['4k3/8/8/8/8/8/8/8 w - - 0 1', 'fen-king-count'],
    ['4k3/8/8/8/8/8/8/3KK3 w - - 0 1', 'fen-king-count'],
    ['P3k3/8/8/8/8/8/8/4K3 w - - 0 1', 'fen-pawn-on-back-rank'],
    ['4k3/8/8/8/8/8/8/4K3 w - -', 'fen-fields'],
  ])('%s is refused %s (AC 4)', (fen, code) => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.create(fen);

    // Assert
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ code }) });
  });

  it('a rank with nine squares is refused fen-bad-placement before the library sees it', () => {
    // Arrange
    const { rules, log } = makeRules();

    // Act
    const r = rules.create('4k4/8/8/8/8/8/8/4K3 w - - 0 1');

    // Assert
    expect(r).toEqual({ ok: false, error: expect.objectContaining({ code: 'fen-bad-placement' }) });
    expect(log).not.toHaveBeenCalled();
  });
});

describe('rules: validateFen and library errors', () => {
  it('validateFen refuses with the same code as create and accepts a valid FEN', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const bad = rules.validateFen('4k3/8/8/8/8/8/8/R3K1R1 w KQ - 0 1');
    const good = rules.validateFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1');

    // Assert
    expect(bad).toEqual({ ok: false, error: expect.objectContaining({ code: 'fen-castling-mismatch' }) });
    expect(good).toEqual({ ok: true, value: true });
  });

  it('a FEN only the library refuses is logged as internal and returned as fen-bad-placement, never thrown', () => {
    // Arrange: every real FEN the library refuses is caught by a wrapper check
    // first (story 002), so make the library's validating load throw on a valid
    // FEN; the wrapper's own skipValidation loads still run.
    const { rules, log } = makeRules();
    const realLoad = Chess.prototype.load;
    const spy = vi.spyOn(Chess.prototype, 'load').mockImplementation(function (this: Chess, fen, options) {
      if (!options?.skipValidation) throw new Error('library refused');
      return realLoad.call(this, fen, options);
    });

    try {
      // Act
      const r = rules.create('4k3/8/8/8/8/8/8/4K3 w - - 0 1');

      // Assert
      expect(r).toEqual({ ok: false, error: expect.objectContaining({ code: 'fen-bad-placement' }) });
      expect(log).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });
});
