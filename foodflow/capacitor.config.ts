import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App de Android con el panel del restaurante (Burger Steak).
 * Se compila en GitHub Actions: .github/workflows/foodflow-android.yml
 */
const config: CapacitorConfig = {
  appId: 'mx.craftcode.burgersteak.panel',
  appName: 'Panel Burger Steak',
  webDir: 'dist-panel',
  android: { allowMixedContent: false, backgroundColor: '#111110' },
  server: { androidScheme: 'https' },
};

export default config;
