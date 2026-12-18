// PROTOTYPE - NOT FOR PRODUCTION. Intl.PluralRules('vi') in real Chrome.
import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: process.env.SPIKE_BROWSER });
const p = await (await b.newContext()).newPage();
console.log('chrome', b.version(), await p.evaluate(() => { const r = new Intl.PluralRules('vi'); return [0,1,2,5,21,1.5].map(n => n + ':' + r.select(n)).join(' ') + ' categories ' + JSON.stringify(r.resolvedOptions().pluralCategories); }));
await b.close();
