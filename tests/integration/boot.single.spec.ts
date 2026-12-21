// Playwright `boot` project: the single-file build, dist-single/index.html,
// opened from disk with no server. An engine-less boot smoke only: a spec that
// needs the engine, IndexedDB or Web Locks is a *.served.spec.ts. `npm run
// smoke` runs this test alone, through playwright.smoke.config.ts.
import { expect, test } from '@playwright/test';

test('the single-file build boots with no errors @boot', async ({ page }) => {
  // Arrange
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // Act
  await page.goto('./index.html');

  // Assert
  await expect(page.locator('#app')).toHaveAttribute('data-booted', 'true');
  expect(errors).toEqual([]);
});
