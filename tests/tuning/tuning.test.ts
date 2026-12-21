// FI-006 Tuning build gate (story-006, ADR-0008 §5). The `tuning` Vitest
// project: `npm run build` and `npm run build:single` run it before tsc and
// vite build, so a bad value in data/tuning/tuning.json stops the build
// before dist/ or dist-single/ is written.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateTuning } from './limits';

const TUNING_FILE = new URL('../../data/tuning/tuning.json', import.meta.url);

describe('data/tuning/tuning.json', () => {
  it('passes validateTuning with no errors', () => {
    // Arrange
    const config: unknown = JSON.parse(readFileSync(TUNING_FILE, 'utf8'));

    // Act
    const { errors, unsourced } = validateTuning(config);

    // Assert
    console.log(`tuning: ${unsourced.length} keys have no sourced range (structural minimum only): ${unsourced.join(', ')}`);
    expect(errors.map((f) => f.message)).toEqual([]);
  });
});
