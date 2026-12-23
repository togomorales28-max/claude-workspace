import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, rollupOptions: { output: { manualChunks: (id: string) => id.includes('rapier') ? 'rapier' : id.includes('node_modules/three') ? 'three' : undefined } } },
  server: { port: 5173, fs: { strict: false } },
});
