// PROTOTYPE - NOT FOR PRODUCTION. Same measurement in real Chrome, plus the Blob + <a download> save (ADR-0012 FileSaver).
// Run from the repo root: SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/export-spike/run-chrome.mjs
import { chromium } from '@playwright/test'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises';
const here = new URL('./', import.meta.url);
const files = { '/chess.js': 'node_modules/chess.js/dist/esm/chess.js', '/build-export.js': 'build-export.js', '/games.json': 'games.json' };
const page = `<!DOCTYPE html><!-- PROTOTYPE - NOT FOR PRODUCTION --><html><body><button id="save">save</button><script type="module">
import { Chess } from './chess.js'; import { buildExport } from './build-export.js';
const games = await (await fetch('./games.json')).json();
window.measure = (wrapperish) => { buildExport(Chess, games, { wrapperish }); const r = Array.from({ length: 5 }, () => buildExport(Chess, games, { wrapperish })); const ms = r.map(x => x.ms).sort((a, b) => a - b); return { median: Math.round(ms[2]), min: Math.round(ms[0]), max: Math.round(ms[4]), bytes: r[0].bytes }; };
document.getElementById('save').onclick = () => {           // ADR-0012 saveText inside the tap
  const text = JSON.stringify({ schema: 'ichess-mistakelog', schemaVersion: 1, games: games.slice(0, 3) }, null, 2);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'ichess-mistakelog-abcd1234-20261218-0930.json'; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
};
window.ready = true;
</script></body></html>`;
const server = createServer(async (q, s) => { if (q.url === '/') return s.writeHead(200, { 'content-type': 'text/html' }).end(page);
  const f = files[q.url]; if (!f) return s.writeHead(404).end(); s.writeHead(200, { 'content-type': q.url.endsWith('.json') ? 'application/json' : 'text/javascript' }).end(await readFile(new URL(f, here))); }).listen(4831);
const b = await chromium.launch({ executablePath: process.env.SPIKE_BROWSER });
const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage(); await p.goto('http://localhost:4831/'); await p.waitForFunction(() => window.ready);
const out = { chrome: b.version(), raw: await p.evaluate(() => window.measure(false)), wrapperish: await p.evaluate(() => window.measure(true)) };
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#save')]);
const path = await dl.path(); const body = JSON.parse(await readFile(path, 'utf8'));
out.download = { suggestedFilename: dl.suggestedFilename(), schemaVersion: body.schemaVersion, games: body.games.length };
await b.close(); server.close(); console.log(JSON.stringify(out));
