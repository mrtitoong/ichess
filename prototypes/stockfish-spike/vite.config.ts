// PROTOTYPE - NOT FOR PRODUCTION
// Spike: Stockfish 19.0.1 lite-single in a Web Worker under Vite 8.3.4.
// Same shape as the game's planned release: base './', engine files in public/
// (copied verbatim, not hashed), no COOP/COEP headers anywhere.
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  publicDir: 'public',
  build: { outDir: 'dist', emptyOutDir: true },
});
