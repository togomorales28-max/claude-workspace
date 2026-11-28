import { missingConfig } from '@/lib/env';

/**
 * Indicador temporal de desarrollo: muestra en qué fase se construye un área
 * y qué configuración externa falta. Se elimina al completar la Fase 9.
 */
export function BuildStatus({ area, phase }: { area: string; phase: string }) {
  const missing = missingConfig();
  return (
    <main className="theme-admin grid min-h-dvh place-items-center bg-canvas p-6">
      <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6">
        <p className="font-mono text-xs uppercase tracking-wider text-ink-3">{phase}</p>
        <h1 className="mt-2 text-lg font-semibold text-ink">{area}</h1>
        <p className="mt-1 text-sm text-ink-2">Esta área se construye en la fase indicada.</p>
        {missing.length > 0 && (
          <div className="mt-5 rounded-control bg-warning-soft p-3 text-sm text-warning">
            Falta configurar: <span className="font-mono">{missing.join(', ')}</span>
          </div>
        )}
      </div>
    </main>
  );
}
