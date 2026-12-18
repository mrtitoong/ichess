// PROTOTYPE - NOT FOR PRODUCTION. Smoke config: the main config minus webServer, boot project only,
// because 1.64.1 starts every webServer whatever --project selects (spike E3).
import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({ ...base, webServer: undefined, projects: base.projects!.filter(p => p.name === 'boot') });
