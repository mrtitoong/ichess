// PROTOTYPE - NOT FOR PRODUCTION. ADR-0006 Decision 6 shape: test block in vite.config.ts with inline projects.
import { defineConfig } from 'vitest/config';
export default defineConfig(({ mode }) => ({
  base: './',
  define: { __ROOT_MARK__: JSON.stringify('root-define:' + mode) },
  build: { outDir: 'dist', emptyOutDir: true },
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'], exclude: ['tests/unit/curriculum/content/**'] } },
      { test: { name: 'content', include: ['tests/unit/curriculum/content/**/*.test.ts'] } },
      { extends: true, test: { name: 'content-ext', include: ['tests/unit/curriculum/content/**/*.test.ts'] } },
    ],
  },
}));
