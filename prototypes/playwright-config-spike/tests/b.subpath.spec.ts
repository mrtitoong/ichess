// PROTOTYPE - NOT FOR PRODUCTION.
import { test, expect } from '@playwright/test';
test('subpath: ./ stays under the prefix and relative assets resolve there', async ({ page, baseURL }, info) => {
  console.log(`[subpath] project=${info.project.name} baseURL=${baseURL}`);
  expect(baseURL).toBe('http://localhost:4802/ichess/');
  await page.goto('./');
  expect(new URL(page.url()).pathname).toBe('/ichess/');
  await expect(page.locator('#m')).toHaveText('app.js ran at /ichess/');
});
test('subpath: a leading slash escapes the prefix (why specs must use ./)', async ({ page }) => {
  const res = await page.goto('/');
  expect(new URL(page.url()).pathname).toBe('/');
  expect(res?.status()).toBe(404);
});
