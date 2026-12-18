// PROTOTYPE - NOT FOR PRODUCTION.
import { test, expect } from '@playwright/test';
test('served: baseURL is the preview root and a relative goto loads dist/', async ({ page, baseURL }, info) => {
  console.log(`[served] project=${info.project.name} baseURL=${baseURL}`);
  expect(baseURL).toBe('http://localhost:4801/');
  await page.goto('./');
  await expect(page).toHaveTitle('served');
  await expect(page.locator('#m')).toHaveText('app.js ran at /');
});
