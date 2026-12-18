// PROTOTYPE - NOT FOR PRODUCTION. ADR-0009 verification items 1 (mouse) and 2 (reduced motion) in real Chrome.
// Run from the repo root: SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/board-pointer-spike/run-mouse.mjs
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('./index.html', import.meta.url));
const server = createServer((q, s) => s.writeHead(200, { 'content-type': 'text/html' }).end(html)).listen(4821);
const URL_ = 'http://localhost:4821/';
const browser = await chromium.launch({ executablePath: process.env.SPIKE_BROWSER, headless: !process.env.HEADFUL });
const out = { browser: browser.version() };
async function fresh(opts = {}) { const ctx = await browser.newContext({ viewport: { width: 800, height: 700 }, ...opts }); const p = await ctx.newPage(); await p.goto(URL_); return p; }
const center = async (p, file, rankFromTop) => { const b = await p.locator('#board').boundingBox(); const px = Math.min(b.width, b.height); const ox = b.x + (b.width - px) / 2, oy = b.y + (b.height - px) / 2; return { x: ox + (file + 0.5) * px / 8, y: oy + (rankFromTop + 0.5) * px / 8, b }; };
const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__spike)));
const settle = (p) => p.waitForTimeout(250);

// A: capture keeps events after leaving the board and the window; release outside the window = no square
{ const p = await fresh(); const c = await center(p, 4, 6);
  await p.mouse.move(c.x, c.y); await p.mouse.down();
  await p.mouse.move(c.b.x + c.b.width + 40, c.y, { steps: 3 });          // off the board, inside the window
  const m1 = (await S(p)).moves ?? 0;
  await p.mouse.move(-40, -40, { steps: 3 });                              // outside the window
  const s1 = await S(p); await p.mouse.up(); await settle(p); const s2 = await S(p);
  out.A_capture = { movesAfterLeavingBoard: m1, movesAfterLeavingWindow: s1.moves, lastMoveBoardCoords: s1.lastMove, ends: s2.ends }; }

// B: drop outside the board inside the window = no square, piece returns
{ const p = await fresh(); const c = await center(p, 4, 6);
  await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.b.x + c.b.width / 2, c.b.y + c.b.height + 30, { steps: 4 }); await p.mouse.up(); await settle(p);
  const s = await S(p); out.B_dropOutside = { ends: s.ends, pieceCx: await p.locator('#piece').getAttribute('cx') }; }

// C: right button starts no gesture
{ const p = await fresh(); const c = await center(p, 4, 6);
  await p.mouse.move(c.x, c.y); await p.mouse.down({ button: 'right' }); await p.mouse.move(c.x + 60, c.y, { steps: 3 }); await p.mouse.up({ button: 'right' }); await settle(p);
  const s = await S(p); out.C_rightButton = { ignoredButton: s.events.includes('ignored-button'), downs: s.events.filter(e => String(e).startsWith('down')).length, ends: s.ends }; }

// D: page scroll during the drag; the next sample maps by the re-read rect
{ const p = await fresh(); const c = await center(p, 4, 6);
  await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 5, c.y + 5);
  const y0 = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 120); await p.waitForTimeout(300); const y1 = await p.evaluate(() => scrollY);
  const t = await center(p, 2, 3);                                         // c5 at its post-scroll screen position
  await p.mouse.move(t.x, t.y, { steps: 4 }); await p.mouse.up(); await settle(p);
  const s = await S(p); out.D_scroll = { scrollBefore: y0, scrollAfter: y1, expected: 'c5', ends: s.ends }; }

// E: a normal drop ends exactly once (no trailing cancel from lostpointercapture)
{ const p = await fresh(); const c = await center(p, 4, 6); const t = await center(p, 4, 4);
  await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(t.x, t.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
  const s = await S(p); out.E_singleEnd = { ends: s.ends, lostpointercaptureSeen: s.events.filter(e => e === 'lostpointercapture').length }; }

// Item 2: reduced motion via media emulation
for (const rm of ['reduce', 'no-preference']) {
  const p = await fresh({ reducedMotion: rm }); await p.click('#anim'); await p.waitForTimeout(500);
  const s = await S(p); (out.item2 ??= {})[rm] = { matchMedia: s.reducedMotion, landed: s.landed, events: s.events.filter(e => e === 'move-played' || e === 'move-landed') }; }

// Negative controls: the checks must fail when the mechanism is removed
{ const ctx = await browser.newContext({ viewport: { width: 800, height: 700 } }); const p = await ctx.newPage(); await p.goto(URL_ + '?nocapture'); const c = await center(p, 4, 6);
  await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.b.x + c.b.width + 40, c.y, { steps: 3 }); const m = (await S(p)).moves ?? 0;
  await p.mouse.move(-40, -40, { steps: 3 }); await p.mouse.up(); await settle(p); const s = await S(p);
  out.NEG_nocapture = { movesAfterLeavingBoard: m, ends: s.ends }; }
{ const ctx = await browser.newContext({ viewport: { width: 800, height: 700 } }); const p = await ctx.newPage(); await p.goto(URL_ + '?noreread'); const c = await center(p, 4, 6);
  await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 5, c.y + 5); await p.mouse.wheel(0, 120); await p.waitForTimeout(300);
  const t = await center(p, 2, 3); await p.mouse.move(t.x, t.y, { steps: 4 }); await p.mouse.up(); await settle(p);
  out.NEG_noreread = { expected: 'c5', ends: (await S(p)).ends }; }
await browser.close(); server.close();
console.log(JSON.stringify(out, null, 1));
