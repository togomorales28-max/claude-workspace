import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';

export function RouteError() {
  const error = useRouteError();
  // Un despliegue nuevo invalida los chunks anteriores: recargar lo resuelve.
  const chunkFailed = error instanceof Error && /dynamically imported module|Failed to fetch/i.test(error.message);
  const message = isRouteErrorResponse(error)
    ? `${error.status} · ${error.statusText}`
    : chunkFailed
      ? 'Hay una versión nueva de la aplicación.'
      : 'Algo salió mal al cargar esta página.';

  return (
    <main className="theme-admin grid min-h-dvh place-items-center bg-canvas p-6 text-center">
      <div className="max-w-sm">
        <h1 className="text-lg font-semibold text-ink">{message}</h1>
        <p className="mt-2 text-sm text-ink-2">Recarga la página. Si el problema continúa, vuelve al inicio.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => window.location.reload()} className="h-10 rounded-control bg-ink px-4 text-sm font-medium text-white">
            Recargar
          </button>
          <Link to="/" className="inline-flex h-10 items-center rounded-control border border-line-strong px-4 text-sm font-medium text-ink">
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
