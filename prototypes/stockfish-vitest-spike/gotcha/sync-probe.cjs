// PROTOTYPE - NOT FOR PRODUCTION. The 2026-12-10 probe WITHOUT setImmediate (commands sent inside onLine).
let r = 0;
const sf = require('stockfish')('lite-single', (line) => {
  if (line === 'readyok' && !r) { r = 1; sf.processCommand('ucinewgame'); sf.processCommand('position fen 4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1'); sf.processCommand('go depth 14'); }
  if (line.startsWith('bestmove')) { console.log(line); sf.terminate(); }
});
sf.processCommand('uci'); sf.processCommand('isready');
