// PROTOTYPE - NOT FOR PRODUCTION. Median of 7 runs in Node, after one warm-up.
import { Chess } from 'chess.js'; import { readFileSync } from 'node:fs'; import { buildExport } from './build-export.js';
const games = JSON.parse(readFileSync('games.json', 'utf8'));
for (const wrapperish of [false, true]) { buildExport(Chess, games, { wrapperish }); const r = Array.from({ length: 7 }, () => buildExport(Chess, games, { wrapperish }));
  const ms = r.map(x => x.ms).sort((a, b) => a - b); console.log(`node ${process.version} wrapperish=${wrapperish} median=${ms[3].toFixed(0)} ms min=${ms[0].toFixed(0)} max=${ms[6].toFixed(0)} bytes=${r[0].bytes} pgnFailures=${r[0].pgnFailures}`); }
