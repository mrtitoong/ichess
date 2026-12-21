// Playwright `served` project: dist/ over http from `vite preview`, at the
// origin root. The port lives only in playwright.config.ts; navigate with `./`.
import { expect, test } from '@playwright/test';

test('the served build boots with no errors', async ({ page }) => {
  // Arrange
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // Act
  await page.goto('./');

  // Assert
  await expect(page.locator('#app')).toHaveAttribute('data-booted', 'true');
  expect(errors).toEqual([]);
});
