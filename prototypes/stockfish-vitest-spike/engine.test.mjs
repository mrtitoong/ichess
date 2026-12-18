// PROTOTYPE - NOT FOR PRODUCTION. Can Vitest 5 run Stockfish 19.0.1 lite-single in Node?
import { test, expect, afterAll } from 'vitest';
import { startEngine } from './engine.mjs';
const e = startEngine();
afterAll(() => e.terminate());
const search = async (fen, depth) => {
  e.send('ucinewgame'); e.send('isready'); await e.waitFor(l => l === 'readyok');
  e.send(`position fen ${fen}`); e.send(`go depth ${depth}`);
  const { line, lines } = await e.waitFor(l => l.startsWith('bestmove'));
  const last = lines.filter(l => l.startsWith(`info depth ${depth} `)).pop() ?? '';
  return { best: line.split(' ')[1], score: last.match(/score (cp|mate) (-?\d+)/), lines };
};
test('uci handshake reaches uciok and readyok', async () => {
  const t0 = Date.now();
  e.send('uci'); const { lines } = await e.waitFor(l => l === 'uciok');
  e.send('isready'); await e.waitFor(l => l === 'readyok');
  console.log('handshake ms', Date.now() - t0, '|', lines.find(l => l.startsWith('id name')));
});
test('start position depth 12 returns a legal-looking bestmove with a cp score', async () => {
  const t0 = Date.now();
  const r = await search('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 12);
  console.log('startpos', r.best, r.score?.[0], Date.now() - t0, 'ms');
  expect(r.best).toMatch(/^[a-h][1-8][a-h][1-8][qrbn]?$/);
  expect(r.score?.[1]).toBe('cp');
});
test('score sign is from the side to move: black to move, down a queen -> negative', async () => {
  const r = await search('4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1', 12);
  console.log('black-to-move', r.best, r.score?.[0]);
  expect(Number(r.score?.[2])).toBeLessThan(0);
  const w = await search('4k3/4p3/8/8/8/8/3Q4/4K3 w - - 0 1', 12);
  console.log('white-to-move', w.best, w.score?.[0]);
  expect(w.score?.[1] === 'mate' || Number(w.score?.[2]) > 0).toBe(true);
});
test('mate in 1 is found and reported as score mate 1', async () => {
  const r = await search('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 8);   // Ra8#
  console.log('mate-in-1', r.best, r.score?.[0]);
  expect(r.best).toBe('a1a8'); expect(r.score?.[0]).toBe('score mate 1');
});
