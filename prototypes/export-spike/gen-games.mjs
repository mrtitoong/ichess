// PROTOTYPE - NOT FOR PRODUCTION. 200 games of up to 80 random legal plies (seeded), stored as UCI like a mistake-log record.
import { Chess } from 'chess.js';
import { writeFileSync } from 'node:fs';
let seed = 20261218; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const games = [];
while (games.length < 200) {
  const g = new Chess(); const moves = [];
  while (moves.length < 80 && !g.isGameOver()) { const ms = g.moves({ verbose: true }); const m = ms[Math.floor(rnd() * ms.length)]; g.move(m); moves.push(m.from + m.to + (m.promotion ?? '')); }
  games.push({ gameId: 'g' + games.length, startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves, learner: games.length % 2 ? 'b' : 'w',
               result: { winner: 'draw', reason: 'agreement', external: true }, endedAt: 1765000000000 + games.length, mistakes: [{ ply: 7, kind: 'hanging-piece', topic: 'hanging', loss: 320 }] });
}
writeFileSync('games.json', JSON.stringify(games));
console.log('games', games.length, 'plies', games.reduce((a, g) => a + g.moves.length, 0));
