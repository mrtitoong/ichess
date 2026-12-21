// CR-002 FEN checks part 2 (chess-rules story-002, ADR-0004 §3, Validation 2).
// AC FEN strings are the GDD Acceptance Criteria text, verbatim.
import { describe, expect, it, vi } from 'vitest';
import { createRules } from '../../../src/foundation/rules';
import type { RejectCode, Rules } from '../../../src/foundation/rules';

function makeRules(): { rules: Rules; log: ReturnType<typeof vi.fn> } {
  const log = vi.fn();
  return { rules: createRules({ log }), log };
}

function refusedWith(code: RejectCode) {
  return { ok: false, error: expect.objectContaining({ code }) };
}

describe('rules.create: en passant square (AC 31)', () => {
  it('e6 with no black pawn on e5 is refused fen-ep-mismatch (AC 31)', () => {
    // Arrange
    const { rules, log } = makeRules();

    // Act
    const r = rules.create('4k3/8/8/3pP3/8/8/8/4K3 w - e6 0 2');

    // Assert
    expect(r).toEqual(refusedWith('fen-ep-mismatch'));
    expect(log).not.toHaveBeenCalled();
  });

  it('d6 behind a black pawn on d5 with a white pawn beside it is accepted', () => {
    // Arrange
    const { rules, log } = makeRules();

    // Act
    const r = rules.create('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2');

    // Assert
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(rules.legalMoves(r.value, 'e5')).toContain('e5d6');
    expect(log).not.toHaveBeenCalled();
  });

  it('d3 behind a white pawn on d4 with Black to move and a black pawn beside it is accepted', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.validateFen('4k3/8/8/8/3Pp3/8/8/4K3 b - d3 0 1');

    // Assert
    expect(r).toEqual({ ok: true, value: true });
  });

  it('an edge-file square with its one neighbour pawn is accepted', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.validateFen('4k3/8/8/pP6/8/8/8/4K3 w - a6 0 2');

    // Assert
    expect(r).toEqual({ ok: true, value: true });
  });

  it.each([
    ['a square on the wrong rank for the side to move', '4k3/8/8/8/3Pp3/8/8/4K3 w - d3 0 1'],
    ['a rank-6 square with Black to move', '4k3/8/8/3pP3/8/8/8/4K3 b - d6 0 2'],
    ['an occupied en passant square', '4k3/8/3n4/3pP3/8/8/8/4K3 w - d6 0 2'],
    ['a pawn of the side to move in front of the square', '4k3/8/8/3PP3/8/8/8/4K3 w - d6 0 2'],
    ['no pawn of the side to move beside the moved pawn', '4k3/8/8/3p4/8/8/8/4K3 w - d6 0 2'],
    ['a capturer two files away, not beside', '4k3/8/8/3p1P2/8/8/8/4K3 w - d6 0 2'],
    ['a field that is not a square', '4k3/8/8/3pP3/8/8/8/4K3 w - d9 0 2'],
    ['an uppercase square', '4k3/8/8/3pP3/8/8/8/4K3 w - D6 0 2'],
  ])('%s is refused fen-ep-mismatch', (_scenario, fen) => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.validateFen(fen);

    // Assert
    expect(r).toEqual(refusedWith('fen-ep-mismatch'));
  });
});

describe('rules.create: counters (AC 37)', () => {
  it.each([
    '4k3/8/8/8/8/8/8/4K3 w - - x 1',
    '4k3/8/8/8/8/8/8/4K3 w - - -1 1',
    '4k3/8/8/8/8/8/8/4K3 w - - 0 0',
    '4k3/8/8/8/8/8/8/4K3 w - - 1.5 1',
    '4k3/8/8/8/8/8/8/4K3 w - - 0 1.5',
    '4k3/8/8/8/8/8/8/4K3 w - - +1 1',
    '4k3/8/8/8/8/8/8/4K3 w - - 1e2 1',
  ])('%s is refused fen-bad-counters before the library sees it', (fen) => {
    // Arrange
    const { rules, log } = makeRules();

    // Act
    const r = rules.create(fen);

    // Assert
    expect(r).toEqual(refusedWith('fen-bad-counters'));
    expect(log).not.toHaveBeenCalled();
  });

  it('half-move 0 and move number 1 are accepted', () => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.validateFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1');

    // Assert
    expect(r).toEqual({ ok: true, value: true });
  });
});

describe('rules.validateFen: one FEN per rejection code (ADR-0004 Validation 2)', () => {
  it.each<[RejectCode, string]>([
    ['fen-fields', '4k3/8/8/8/8/8/8/4K3 w - -'],
    ['fen-bad-placement', '4k3/8/8/8/8/8/8/4K4 w - - 0 1'],
    ['fen-king-count', '4k3/8/8/8/8/8/8/8 w - - 0 1'],
    ['fen-pawn-on-back-rank', '4k3/8/8/8/8/8/8/P3K3 w - - 0 1'],
    ['fen-side-not-to-move-in-check', '4k3/8/8/8/8/8/8/4R1K1 w - - 0 1'],
    ['fen-castling-mismatch', '4k3/8/8/8/8/8/8/4K3 w K - 0 1'],
    ['fen-ep-mismatch', '4k3/8/8/3pP3/8/8/8/4K3 w - e6 0 2'],
    ['fen-bad-counters', '4k3/8/8/8/8/8/8/4K3 w - - 1.5 1'],
  ])('%s: %s is refused with that code', (code, fen) => {
    // Arrange
    const { rules, log } = makeRules();

    // Act
    const r = rules.validateFen(fen);

    // Assert
    expect(r).toEqual(refusedWith(code));
    expect(log).not.toHaveBeenCalled();
  });
});

describe('rules.validateFen: the first failing check in ADR-0004 §3 order is reported', () => {
  it.each<[string, RejectCode, string]>([
    ['fields and bad placement', 'fen-fields', '4k3/8/8/8/8/8/8/4K4 w - - 0'],
    ['bad placement and king count', 'fen-bad-placement', '4k3/8/8/8/8/8/8/7 w - - 0 1'],
    ['king count and pawn on back rank', 'fen-king-count', 'P3k3/8/8/8/8/8/8/8 w - - 0 1'],
    ['pawn on back rank and side not to move in check', 'fen-pawn-on-back-rank', '4k3/8/8/8/8/8/8/P3R1K1 w - - 0 1'],
    ['side not to move in check and castling', 'fen-side-not-to-move-in-check', '4k3/8/8/8/8/8/8/4R1K1 w q - 0 1'],
    ['castling and en passant', 'fen-castling-mismatch', '4k3/8/8/3pP3/8/8/8/4K3 w K e6 0 2'],
    ['en passant and counters', 'fen-ep-mismatch', '4k3/8/8/3pP3/8/8/8/4K3 w - e6 x 2'],
    ['every check after fields', 'fen-bad-placement', 'P3k3/8/8/3pP3/8/8/8/P3R2 w K e6 x 0'],
    ['every check after bad placement', 'fen-king-count', 'P3k3/8/8/3pP3/8/8/8/P3R3 w K e6 x 0'],
  ])('%s: reports %s', (_rules, code, fen) => {
    // Arrange
    const { rules } = makeRules();

    // Act
    const r = rules.validateFen(fen);

    // Assert
    expect(r).toEqual(refusedWith(code));
  });
});
