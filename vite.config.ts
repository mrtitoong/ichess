// npm run build        -> dist/: the shipped static folder (itch.io, a website),
//                         served over http; public/ is copied into it as-is
//                         (the Stockfish worker and wasm, ADR-0002).
// npm run build:single -> dist-single/index.html: one file with the code
//                         inlined, opened from disk. An engine-less boot smoke
//                         only: no public/ files, so it holds only index.html.
// Vitest reads the test block; Playwright has its own config.
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  // Relative paths, so the build works from any folder, itch.io included.
  base: './',
  // public/ holds the engine files, copied byte-for-byte into dist/ and never
  // bundled. The single-file build excludes it (TR-build-001): a worker and a
  // wasm cannot live inside one HTML file, so dist-single/ holds only index.html.
  publicDir: mode === 'single' ? false : 'public',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  // The game's page only: other pages in the project (one-shots in prototypes/)
  // are not scanned for packages.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    emptyOutDir: true,
  },
  // Vitest projects (ADR-0006 §6, ADR-0008 §5): unit runs on its own
  // (npm run test:unit); tuning is the build gate that both build scripts run
  // before tsc and vite build. The curriculum epic adds a content project.
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      { test: { name: 'tuning', include: ['tests/tuning/**/*.test.ts'] } },
    ],
  },
}));
