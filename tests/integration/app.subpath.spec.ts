// Playwright `served-subpath` project: dist/ over http under a sub-path prefix
// (tools/serve-subpath.mjs), as a host such as itch.io serves it. The port and
// prefix live only in playwright.config.ts; navigate with `./`, never `/`,
// which would leave the prefix.
import { expect, test } from '@playwright/test';

test('the build served under a sub-path boots with no errors', async ({ page, baseURL }) => {
  // Arrange
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // Act
  await page.goto('./');

  // Assert
  expect(page.url()).toBe(baseURL);
  await expect(page.locator('#app')).toHaveAttribute('data-booted', 'true');
  expect(errors).toEqual([]);
});
