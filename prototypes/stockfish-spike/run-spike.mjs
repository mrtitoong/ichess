// PROTOTYPE - NOT FOR PRODUCTION
// Drives the spike page in Chromium for each target URL and prints a JSON report.
// Usage: node run-spike.mjs <label>=<url> ...   (screenshots -> production/qa/evidence/)
import { chromium } from '@playwright/test';
import path from 'node:path';
const evidence = path.resolve(import.meta.dirname, '../../production/qa/evidence');
const browser = await chromium.launch({ channel: process.env.SPIKE_CHANNEL ?? 'chrome' });
const report = [];
for (const arg of process.argv.slice(2)) {
  const [label, url] = arg.split(/=(.*)/s);
  const page = await browser.newPage();
  const consoleErrors = [];
  const files = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  page.on('response', async (r) => {
    if (/stockfish|index\.html|\/$/.test(r.url())) {
      const h = r.headers();
      files.push({ url: r.url(), status: r.status(), type: h['content-type'],
        coop: h['cross-origin-opener-policy'] ?? null, coep: h['cross-origin-embedder-policy'] ?? null });
    }
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__spike?.done, null, { timeout: 30_000 }).catch(() => {});
  const spike = await page.evaluate(() => window.__spike);
  const shot = path.join(evidence, `2026-12-10-stockfish-spike-${label}.png`);
  await page.screenshot({ path: shot });
  report.push({ label, url, spike, files, consoleErrors, screenshot: path.relative(path.resolve(evidence, '../../..'), shot) });
  await page.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 2));
