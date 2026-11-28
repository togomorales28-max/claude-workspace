import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': r('./src'),
      '@shared': r('./supabase/functions/_shared/domain'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/domain/**/*.test.ts'],
  },
});
