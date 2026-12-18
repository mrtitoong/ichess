// PROTOTYPE - NOT FOR PRODUCTION. Three inline projects as in ADR-0006 §6 amended by ADR-0008.
import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './', build: { outDir: 'dist', emptyOutDir: true },
  test: { projects: [
    { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'], exclude: ['tests/unit/curriculum/content/**'] } },
    { test: { name: 'content', include: ['tests/unit/curriculum/content/**/*.test.ts'] } },
    { test: { name: 'tuning', include: ['tests/tuning/**/*.test.ts'] } },
  ] },
});
