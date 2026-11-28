import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Pruebas contra Supabase local (npm run db:start && npm run functions:serve). */
export default defineConfig({
  resolve: { alias: { '@': r('./src'), '@shared': r('./supabase/functions/_shared/domain') } },
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
