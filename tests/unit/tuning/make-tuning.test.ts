// FI-006 Tuning fixture (story-006, ADR-0008 §5).
import { describe, expect, it } from 'vitest';
import { makeTuning } from '../../fixtures/tuning';
import { validateTuning } from '../../tuning/limits';

describe('makeTuning', () => {
  it('returns a config that passes validateTuning', () => {
    // Arrange / Act
    const { errors } = validateTuning(makeTuning());

    // Assert
    expect(errors).toEqual([]);
  });

  it('an override replaces only that key of that section', () => {
    // Arrange
    const base = makeTuning();

    // Act
    const tuned = makeTuning({ aiOpponent: { bot_min_think_ms: 0 } });

    // Assert
    expect(tuned.aiOpponent).toEqual({ ...base.aiOpponent, bot_min_think_ms: 0 });
    expect({ ...tuned, aiOpponent: base.aiOpponent }).toEqual(base);
  });

  it('returns a new object on every call', () => {
    // Arrange / Act
    const a = makeTuning();
    const b = makeTuning();

    // Assert
    expect(a).not.toBe(b);
    expect(a.engine.levels).not.toBe(b.engine.levels);
  });
});
