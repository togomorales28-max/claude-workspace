import { missingConfig } from '@/lib/env';

/** Se muestra si faltan variables de entorno públicas (despliegue sin configurar). */
export function BuildStatus({ area }: { area: string; phase?: string }) {
  const missing = missingConfig();
  return (
    <main className="theme-admin grid min-h-dvh place-items-center bg-canvas p-6">
      <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6">
        <h1 className="text-lg font-semibold text-ink">{area}</h1>
        <p className="mt-1 text-sm text-ink-2">La aplicación no está conectada a su base de datos.</p>
        {missing.length > 0 && (
          <div className="mt-5 rounded-control bg-warning-soft p-3 text-sm text-warning">
            Configura en el hosting: <span className="font-mono">{missing.join(', ')}</span>
          </div>
        )}
      </div>
    </main>
  );
}
