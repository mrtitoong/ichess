// Playwright boot smoke (`npm run smoke`): the main config with no web server
// and only the `boot` project, so it runs on a checkout with no dist/.
// Playwright 1.64.1 starts every webServer whatever --project selects
// (ADR-0002 Decision 6), hence this separate config.
import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  webServer: undefined,
  projects: (base.projects ?? []).filter(project => project.name === 'boot'),
});
