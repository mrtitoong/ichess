// PROTOTYPE - NOT FOR PRODUCTION. Negative control: commands sent synchronously inside onLine (no setImmediate).
import { test, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
test('sync processCommand inside onLine', async () => {
  const result = await new Promise((res) => {
    const t = setTimeout(() => res('timeout (no bestmove in 10 s)'), 10000);
    let sf;
    try {
      sf = require('stockfish')('lite-single', (line) => {
        if (line === 'readyok') { try { sf.processCommand('ucinewgame'); sf.processCommand('position fen 4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1'); sf.processCommand('go depth 14'); } catch (e) { clearTimeout(t); res('threw: ' + e.constructor.name + ': ' + e.message); } }
        if (line.startsWith('bestmove')) { clearTimeout(t); res('ok: ' + line); }
      });
      sf.processCommand('uci'); sf.processCommand('isready');
    } catch (e) { clearTimeout(t); res('threw at start: ' + e.message); }
  });
  console.log('GOTCHA RESULT:', result);
  expect(result.startsWith('ok')).toBe(true);
});
