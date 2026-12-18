// PROTOTYPE - NOT FOR PRODUCTION. Where the export time goes: replay vs pgn() vs JSON.stringify.
import { Chess } from 'chess.js'; import { readFileSync } from 'node:fs';
const games = JSON.parse(readFileSync('games.json', 'utf8'));
const time = (f) => { f(); const r = []; for (let i = 0; i < 5; i++) { const t = performance.now(); f(); r.push(performance.now() - t); } return r.sort((a, b) => a - b)[2].toFixed(0) + ' ms'; };
let built;
console.log('replay only (move with object)', time(() => { built = games.map(r => { const g = new Chess(r.startFen); for (const u of r.moves) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return g; }); }));
console.log('pgn() on replayed games       ', time(() => built.map(g => g.pgn())));
const withPgn = games.map((r, i) => ({ ...r, pgn: built[i].pgn() }));
console.log('JSON.stringify pretty         ', time(() => JSON.stringify({ games: withPgn }, null, 2)));
