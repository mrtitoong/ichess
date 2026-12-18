// PROTOTYPE - NOT FOR PRODUCTION. ADR-0010 Verification Required items 1, 5, 6, the suspend/resume check and the
// file:// console check, in real Chrome via Playwright.
// Run from the repo root: SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/audio-spike/run-desktop.mjs
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { handler } from './server.mjs';

const server = createServer(handler).listen(4824);
const BASE = 'http://localhost:4824/';
// Autoplay policy set explicitly so the test does not depend on Playwright's default switches.
const browser = await chromium.launch({ executablePath: process.env.SPIKE_BROWSER, headless: !process.env.HEADFUL,
  args: ['--autoplay-policy=user-gesture-required'], ignoreDefaultArgs: process.env.KEEP_MUTE ? [] : ['--mute-audio'] });
// Playwright adds --mute-audio by default; with it Chrome starts every AudioContext 'running' (control run: KEEP_MUTE=1).
const out = { browser: browser.version() };

async function fresh(url = BASE, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 700 }, ...opts });
  const p = await ctx.newPage(); const con = [], errs = [];
  p.on('console', m => con.push({ type: m.type(), text: m.text().slice(0, 200) }));
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url); await p.waitForFunction(() => window.__spike.loaded, null, { timeout: 10000 });
  return { p, ctx, con, errs };
}
const S = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__spike)));
const state = p => p.evaluate(() => window.__P.ctx()?.state ?? 'none');
const settle = p => p.waitForTimeout(300);
const pick = s => ({ initialState: s.initialState, decode: s.decode, states: s.states.map(x => x.s), resumeCalls: s.resumeCalls.map(x => x.before) });

// Item 1: decode on a suspended context, before any gesture
{ const { p } = await fresh(); const s = await S(p);
  out.item1_decodeBeforeUnlock = { ...pick(s), stateNow: await state(p), loadMs: s.loadMs, warns: s.warns }; }

// Esc keydown must not unlock; a later non-Esc key does
{ const { p } = await fresh();
  await p.keyboard.press('Escape'); await settle(p); const afterEsc = await state(p);
  await p.keyboard.press('a'); await settle(p); const afterA = await state(p);
  out.esc_then_key = { afterEsc, afterA, resumeCalls: (await S(p)).resumeCalls.map(x => x.before) }; }

// Item 5: mouse pointerup alone, click alone, keydown alone (one listener each)
for (const only of ['pointerup', 'click', 'keydown']) {
  const { p } = await fresh(BASE + '?only=' + only);
  if (only === 'keydown') await p.keyboard.press('a'); else await p.mouse.click(400, 600);
  await settle(p); const s = await S(p);
  out['item5_only_' + only] = { state: await state(p), resumeCalls: s.resumeCalls.length, gestures: s.gestures.map(g => g.type) };
}

// Touch: pointerdown alone does not unlock; the touchend / pointerup does (CDP touch, trusted input)
{ const { p, ctx } = await fresh(BASE, { hasTouch: true }); const cdp = await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 400, y: 600 }] }); await settle(p);
  const afterDown = await state(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await settle(p);
  const s = await S(p);
  out.touch = { afterDownOnly: afterDown, afterUp: await state(p), gestures: s.gestures.map(g => `${g.type}/${g.pt ?? ''}`) }; }

// Play after unlock; first tap on a sound button; suspend() then the next pointerup resumes
{ const { p } = await fresh();
  const btn = p.locator('[data-k="move.place"]');
  await btn.click(); await settle(p);                                        // first gesture: unlocks, its own play is dropped
  await btn.click(); await p.waitForTimeout(400);                            // second tap plays
  const s1 = await S(p);
  await p.evaluate(() => window.__P.ctx().suspend()); await settle(p); const suspended = await state(p);
  const playWhileSuspended = await p.evaluate(() => window.__P.play('move.place'));
  await p.mouse.click(400, 650); await settle(p); const afterClick = await state(p);
  const playAfter = await p.evaluate(() => window.__P.play('move.capture')); await p.waitForTimeout(400);
  const s2 = await S(p);
  out.play_and_suspend = { firstTaps: s1.plays.map(x => `${x.ok ? 'played' : 'dropped'}@${x.state} js=${x.jsMs}ms`), endedAfterTwoTaps: s1.ended,
    suspended, playWhileSuspended, afterClick, playAfter, endedTotal: s2.ended, states: s2.states.map(x => x.s),
    baseLatencyMs: s2.baseLatency == null ? null : +(s2.baseLatency * 1000).toFixed(1), outputLatencyMs: s2.outputLatency == null ? null : +(s2.outputLatency * 1000).toFixed(1) }; }

// Item 6: no AudioContext / constructor throws: unavailable, page still runs, no page error
for (const flag of ['noctx', 'throwctx']) {
  const { p, con, errs } = await fresh(BASE + '?' + flag);
  await p.mouse.click(400, 650); await p.locator('[data-k="move.check"]').click(); await settle(p);
  const s = await S(p);
  out['item6_' + flag] = { available: s.available, ctxError: s.ctxError, hud: await p.locator('#state').textContent(),
    plays: s.plays.map(x => x.ok), pageErrors: errs, consoleErrors: con.filter(m => m.type === 'error'), warns: s.warns.length }; }

// file:// (dist-single has no audio files): which console messages does Chrome print for the failed fetches?
{ const url = pathToFileURL(new URL('./index.html', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')).href;
  const { p, con, errs } = await fresh(url); const s = await S(p);
  out.fileProtocol = { url, decode: Object.fromEntries(Object.entries(s.decode).map(([k, v]) => [k, v.ok ? 'ok' : v.err])),
    consoleByType: con.reduce((a, m) => ((a[m.type] = (a[m.type] || 0) + 1), a), {}), consoleErrors: con.filter(m => m.type === 'error'),
    pageErrors: errs }; }

console.log(JSON.stringify(out, null, 1));
await browser.close(); server.close();
