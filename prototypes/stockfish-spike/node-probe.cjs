// PROTOTYPE - NOT FOR PRODUCTION
const t0 = Date.now();
let r = 0;
const sf = require(process.argv[2])("lite-single", (line) => {
  if (line === "readyok" && !r) { r = 1; console.log("readyok", Date.now() - t0, "ms"); setImmediate(() => {
    sf.processCommand("ucinewgame");
    sf.processCommand("position fen 4k3/4p3/8/8/8/8/3Q4/4K3 b - - 0 1"); sf.processCommand("go depth 14"); }); }
  if (line.startsWith("info depth 14 ")) console.log(line.slice(0, 80));
  if (line.startsWith("bestmove")) { console.log(line, Date.now() - t0, "ms"); sf.terminate(); }
});
sf.processCommand("uci"); sf.processCommand("isready");
