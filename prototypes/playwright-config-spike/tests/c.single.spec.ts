// PROTOTYPE - NOT FOR PRODUCTION.
import { test, expect } from '@playwright/test';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
test('boot: opens single/index.html from disk with no baseURL @boot', async ({ page, baseURL }, info) => {
  console.log(`[boot] project=${info.project.name} baseURL=${baseURL}`);
  expect(baseURL).toBeUndefined();
  const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'single', 'index.html');
  await page.goto(pathToFileURL(file).href);
  await expect(page).toHaveTitle('single');
});
