// PROTOTYPE - NOT FOR PRODUCTION. ADR-0005 Validation 1-3 on real Chrome.
// Run from the repo root: SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/storage-lock-spike/run.mjs
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const html = await readFile(fileURLToPath(new URL('./page.html', import.meta.url)));
const server = createServer((req, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(html)).listen(4811);
const URL_ = 'http://localhost:4811/page.html';
const headless = process.env.HEADFUL ? false : true;
const browser = await chromium.launch({ executablePath: process.env.SPIKE_BROWSER, headless });
const ctx = await browser.newContext();                 // one profile = one origin storage, like real tabs
const final = async (p) => { await p.waitForFunction(() => window.__status && window.__status !== 'opening', null, { timeout: 5000 }); return p.evaluate(() => ({ s: window.__status, ms: window.__ms })); };
const out = { browser: browser.version(), headless };

// V1: tab A holds the lock, then its renderer is killed abruptly; tab B must reach ready.
for (const how of ['chrome://crash', 'CDP Page.crash', 'close runBeforeUnload:false']) {
  const a = await ctx.newPage(); await a.goto(URL_); const ra = await final(a);
  const crashed = new Promise(r => a.once('crash', () => r(true))); let crashSeen = false;
  if (how === 'chrome://crash') { a.goto('chrome://crash').catch(() => {}); crashSeen = await Promise.race([crashed, new Promise(r => setTimeout(() => r(false), 5000))]); }
  else if (how === 'CDP Page.crash') { const c = await ctx.newCDPSession(a); c.send('Page.crash').catch(() => {}); crashSeen = await Promise.race([crashed, new Promise(r => setTimeout(() => r(false), 5000))]); }
  else { await a.close({ runBeforeUnload: false }); crashSeen = 'n/a'; }
  const b = await ctx.newPage(); await b.goto(URL_); const rb = await final(b);
  (out.V1 ??= []).push({ how, A: ra, crashEvent: crashSeen, B: rb });
  await b.close(); if (!a.isClosed()) await a.close().catch(() => {});
}

// V2: two pages opened in the same instant, 20 times; exactly one ready.
const v2 = [];
for (let i = 0; i < 20; i++) {
  const [p, q] = await Promise.all([ctx.newPage(), ctx.newPage()]);
  await Promise.all([p.goto(URL_), q.goto(URL_)]);
  const [rp, rq] = await Promise.all([final(p), final(q)]);
  v2.push([rp.s, rq.s].sort().join('+'));
  await Promise.all([p.close(), q.close()]);
}
out.V2 = v2.reduce((m, k) => (m[k] = (m[k] ?? 0) + 1, m), {});

// V3: reload the primary tab 20 times in a row; every reload ready.
const r = await ctx.newPage(); await r.goto(URL_); await final(r);
const v3 = [];
for (let i = 0; i < 20; i++) { await r.reload(); v3.push(await final(r)); }
out.V3 = { results: v3.reduce((m, x) => (m[x.s] = (m[x.s] ?? 0) + 1, m), {}), msToReady: v3.map(x => x.ms) };

// Negative control: a second tab while the first holds the lock must be other-tab after ~lock_wait_ms.
const n2 = await ctx.newPage(); await n2.goto(URL_); out.negativeControl = await final(n2);
await browser.close(); server.close();
console.log(JSON.stringify(out, null, 1));
