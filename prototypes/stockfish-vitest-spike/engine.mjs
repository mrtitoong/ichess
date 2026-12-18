// PROTOTYPE - NOT FOR PRODUCTION. Minimal NodeTransport as ADR-0003 describes it: createRequire + the package's Node API.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export function startEngine() {
  const listeners = new Set();
  const sf = require('stockfish')('lite-single', (line) => { for (const l of [...listeners]) l(line); });
  const send = (cmd) => setImmediate(() => sf.processCommand(cmd));   // never inside onLine synchronously (spike 2026-12-10 gotcha)
  const waitFor = (pred, ms = 20000) => new Promise((res, rej) => {
    const lines = []; const t = setTimeout(() => { listeners.delete(f); rej(new Error('timeout; last: ' + lines.slice(-3).join(' | '))); }, ms);
    const f = (line) => { lines.push(line); if (pred(line)) { clearTimeout(t); listeners.delete(f); res({ line, lines }); } };
    listeners.add(f);
  });
  return { send, waitFor, terminate: () => sf.terminate() };
}
