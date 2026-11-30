import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// VITE_TARGET=file builds a single self-contained HTML (offline, double-click to play).
const single = process.env.VITE_TARGET === 'file';

export default defineConfig({
  base: './',
  plugins: single ? [viteSingleFile()] : [],
  build: single
    ? { target: 'es2020', outDir: 'dist-file', emptyOutDir: true, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 }
    : { target: 'es2020', chunkSizeWarningLimit: 900 },
  test: { environment: 'node' },
});
