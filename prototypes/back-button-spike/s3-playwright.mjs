// PROTOTYPE - NOT FOR PRODUCTION. ADR-0011 spike S3: what Playwright page.goBack() shows.
// Run from the repo root: node prototypes/back-button-spike/s3-playwright.mjs
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const server = await createServer({ root, configFile: false, logLevel: 'silent', server: { port: 5198, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
// Optional: CHROME_PATH=<chrome.exe> to use an already installed Chromium.
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const settle = (page) => page.waitForTimeout(400);

async function fresh() {
  const page = await (await browser.newContext()).newPage();
  await page.goto(base + 'other.html' + (process.env.SPIKE_MODE ? '?mode=' + process.env.SPIKE_MODE : ''));
  await page.click('#go');                  // enter the app by a link, like a real visit
  await page.waitForSelector('#open');
  await page.evaluate(() => localStorage.removeItem('bbspike.log'));
  return page;
}
const where = (page) => (page.url().includes('other.html') ? 'OUTSIDE (left app)' : 'in app');
const modalOpen = (page) => page.evaluate(() => getComputedStyle(document.getElementById('modal')).display === 'flex').catch(() => false);
const dump = (page) => page.evaluate(() => localStorage.getItem('bbspike.log')).catch(() => '(page gone)');

const results = {};

// S1: Back opens the confirm; a second Back while it is open must stay in the app.
{
  const page = await fresh();
  await page.click('#open'); await settle(page);
  await page.goBack().catch(() => {}); await settle(page);
  const confirmAfterFirst = await modalOpen(page);
  await page.goBack().catch(() => {}); await settle(page);
  results.S1 = { confirmAfterFirstBack: confirmAfterFirst, afterSecondBack: where(page), confirmStillOpen: await modalOpen(page) };
  results.S1.log = await dump(page);
}

// S1-slow: as S1, but wait past the ~5 s user-activation window before each Back,
// so the restore push inside popstate has no user activation.
{
  const page = await fresh();
  await page.click('#open'); await page.waitForTimeout(6000);
  await page.goBack().catch(() => {}); await page.waitForTimeout(6000);
  const confirmAfterFirst = await modalOpen(page);
  await page.goBack().catch(() => {}); await settle(page);
  results.S1slow = { confirmAfterFirstBack: confirmAfterFirst, afterSecondBack: where(page), confirmStillOpen: await modalOpen(page) };
  results.S1slow.log = await dump(page);
}

// S2: Back, tap Stay, Back again must show the confirm again.
{
  const page = await fresh();
  await page.click('#open'); await settle(page);
  await page.goBack().catch(() => {}); await settle(page);
  await page.click('#stay'); await settle(page);
  await page.goBack().catch(() => {}); await settle(page);
  results.S2 = { afterBackStayBack: where(page), confirmShownAgain: await modalOpen(page) };
  results.S2.log = await dump(page);
}

// Leave then Back at Home: must leave the app.
{
  const page = await fresh();
  await page.click('#open'); await settle(page);
  await page.goBack().catch(() => {}); await settle(page);
  await page.click('#go'); await page.waitForTimeout(1200);
  await page.goBack().catch(() => {}); await settle(page);
  results.leaveThenBackAtHome = { where: where(page) };
}

console.log(`Chromium ${browser.version()}`);
for (const [k, v] of Object.entries(results)) {
  const { log, ...rest } = v;
  console.log(`\n## ${k}: ${JSON.stringify(rest)}`);
  if (log) console.log(log.trimEnd());
}
await browser.close();
await server.close();
