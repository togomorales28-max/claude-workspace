import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <main className="theme-admin grid min-h-dvh place-items-center bg-canvas p-6 text-center">
      <div>
        <p className="font-mono text-sm text-ink-3">404</p>
        <h1 className="mt-1 text-lg font-semibold text-ink">Esta página no existe</h1>
        <Link to="/" className="mt-6 inline-flex h-10 items-center rounded-control border border-line-strong px-4 text-sm font-medium text-ink">
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
