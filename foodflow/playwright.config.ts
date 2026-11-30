import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de punta a punta contra Supabase local + `npm run dev`.
 *   npm run db:start && npm run db:reset && npm run functions:serve
 *   npm run e2e
 * Requiere un dueño de prueba (ver tests/e2e/README en README principal).
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', locale: 'es-MX', trace: 'off' },
  projects: [
    { name: 'iPhone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'Android', use: { ...devices['Pixel 7'] } },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: 'npx vite --port 5173 --strictPort', port: 5173, reuseExistingServer: true },
});
