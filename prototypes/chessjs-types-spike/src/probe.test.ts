// PROTOTYPE - NOT FOR PRODUCTION. Vitest 5 imports chess.js and runs it.
import { test, expect } from 'vitest';
import { Chess } from 'chess.js';
test('chess.js runs under Vitest 5', () => {
  const g = new Chess();
  expect(g.move('e4').san).toBe('e4');
  expect(g.moves().length).toBe(20);
});
