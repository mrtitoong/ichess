// PROTOTYPE - NOT FOR PRODUCTION. ADR-0002 Decision 6 shape: 2 webServer entries, 3 projects chosen by filename.
// Run from the repo root: npx playwright test -c prototypes/playwright-config-spike/playwright.config.ts
import { defineConfig } from '@playwright/test';
const P1 = 4801, P2 = 4802, PREFIX = '/ichess/';
export default defineConfig({
  testDir: 'tests',
  reporter: 'list',
  // Same browser the project's checks use (page-shot.sh --which); Playwright's own is not installed.
  use: { launchOptions: { executablePath: process.env.SPIKE_BROWSER } },
  webServer: [
    { name: 'served', command: `npx vite preview site --outDir dist --port ${P1} --strictPort`, url: `http://localhost:${P1}/`, reuseExistingServer: !process.env.CI },
    { name: 'subpath', command: `node serve-subpath.mjs ${P2}`, url: `http://localhost:${P2}${PREFIX}`, reuseExistingServer: !process.env.CI },
  ],
  projects: [
    { name: 'served', testMatch: /.*\.served\.spec\.ts$/, use: { baseURL: `http://localhost:${P1}/` } },
    { name: 'served-subpath', testMatch: /.*\.subpath\.spec\.ts$/, use: { baseURL: `http://localhost:${P2}${PREFIX}` } },
    { name: 'boot', testMatch: /.*\.single\.spec\.ts$/ },
  ],
});
