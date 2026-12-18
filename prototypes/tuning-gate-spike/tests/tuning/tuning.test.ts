// PROTOTYPE - NOT FOR PRODUCTION. Project `tuning`: the real data file must have no findings.
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateTuning } from './limits';
test('data/tuning/tuning.json passes the gate', () => {
  const { errors } = validateTuning(JSON.parse(readFileSync(new URL('../../data/tuning/tuning.json', import.meta.url), 'utf8')));
  expect(errors).toEqual([]);
});
