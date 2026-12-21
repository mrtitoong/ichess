// Playwright: the single-file build opened from disk. npm run smoke runs only
// the @boot test. Minimal stand-in left by story FI-001 after the template
// sample was removed; story FI-004 renames it (boot.single.spec.ts) and adds
// the served and subpath projects.
import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BUILD_URL = pathToFileURL(resolve('dist-single/index.html')).href;

test('the single-file build boots with no errors @boot', async ({ page }) => {
  // Arrange
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // Act
  await page.goto(BUILD_URL);

  // Assert
  await expect(page.locator('#app')).toHaveAttribute('data-booted', 'true');
  expect(errors).toEqual([]);
});
