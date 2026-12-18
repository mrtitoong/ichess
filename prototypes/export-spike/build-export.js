// PROTOTYPE - NOT FOR PRODUCTION. ADR-0012 Decision 1 work per export, with raw chess.js (a lower bound for the wrapper).
// Works in Node and in the browser: buildExport(Chess, games, { wrapperish }) -> { ms, bytes, pgnFailures }
export function buildExport(Chess, games, { wrapperish = false } = {}) {
  const t0 = performance.now(); let pgnFailures = 0;
  const out = games.map((r) => {
    const g = new Chess(r.startFen); const rep = wrapperish ? new Map() : null;
    try {
      for (const u of r.moves) {
        g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        if (rep) { const k = g.fen().split(' ').slice(0, 4).join(' '); rep.set(k, (rep.get(k) ?? 0) + 1); }   // ~ the wrapper's repetition counter
      }
      for (const [k, v] of [['Event', 'iChess'], ['Date', '2026.12.18'], ['White', r.learner === 'w' ? 'Learner' : 'Bot'], ['Black', r.learner === 'b' ? 'Learner' : 'Bot'], ['Result', '1/2-1/2']]) g.setHeader(k, v);
      return { ...r, pgn: g.pgn() };
    } catch { pgnFailures++; return { ...r }; }
  });
  const text = JSON.stringify({ schema: 'ichess-mistakelog', schemaVersion: 1, exportedAt: new Date(0).toISOString(), deviceId: 'x', tabGuard: 'on', games: out }, null, 2);
  return { ms: performance.now() - t0, bytes: text.length, pgnFailures };
}
