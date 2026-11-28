import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const areas = [
  { to: '/r/casa-brasa', title: 'Tienda de demostración', detail: '/r/casa-brasa' },
  { to: '/admin', title: 'Panel del restaurante', detail: '/admin' },
  { to: '/platform', title: 'Panel CraftCode', detail: '/platform' },
];

export function Home() {
  return (
    <main className="theme-admin min-h-dvh bg-canvas px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-lg">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-8" />
          <span className="text-lg font-semibold tracking-tight text-ink">FoodFlow</span>
        </div>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight text-ink">Pedidos y pagos para restaurantes.</h1>
        <p className="mt-3 text-ink-2">Menú, carrito, pago por transferencia y pedidos en tiempo real, sin descargar ninguna app.</p>
        <nav className="mt-10 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
          {areas.map((a) => (
            <Link key={a.to} to={a.to} className="group flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-sunken">
              <span>
                <span className="block text-sm font-medium text-ink">{a.title}</span>
                <span className="block font-mono text-xs text-ink-3">{a.detail}</span>
              </span>
              <ArrowUpRight className="size-4 text-ink-3 transition-transform duration-150 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
