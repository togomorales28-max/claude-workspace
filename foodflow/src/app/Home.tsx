import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Landmark, QrCode, Smartphone } from 'lucide-react';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

const STEPS = [
  { icon: QrCode, title: 'Tu cliente abre tu enlace', body: 'Desde WhatsApp, Facebook, Google Maps o el QR del mostrador. Sin descargar nada, en iPhone o Android.' },
  { icon: Smartphone, title: 'Arma su pedido', body: 'Menú con fotos, opciones, promociones y cupones. Elige recoger o domicilio.' },
  { icon: Landmark, title: 'Paga por transferencia', body: 'Ve tu CLABE y el concepto, transfiere y sube su comprobante. El dinero llega directo a tu cuenta.' },
  { icon: Bell, title: 'Tú lo recibes al instante', body: 'Aviso sonoro en tu panel, confirmas el pago y avanzas el pedido. Tu cliente ve cada paso.' },
];

export function Home() {
  useDocumentMeta('FoodFlow · Pedidos y pagos en línea para restaurantes', {
    description: 'Menú digital, pedidos y pagos por transferencia para restaurantes. Sin apps que instalar.',
    themeColor: '#f6f6f5',
  });
  return (
    <main className="theme-admin min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="size-8" />
          <span className="text-lg font-semibold tracking-tight">FoodFlow</span>
        </div>
        <Link to="/admin" className="inline-flex h-10 items-center rounded-control px-3 text-sm font-medium text-ink hover:bg-sunken">Entrar</Link>
      </header>

      <section className="mx-auto max-w-5xl px-4 pt-12 pb-16 sm:px-6 sm:pt-20">
        <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-line">
          <span className="size-1.5 rounded-full bg-signal ring-2 ring-ink/80" aria-hidden /> Por CraftCode
        </p>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Tu restaurante recibe pedidos y pagos en línea. Tus clientes no instalan nada.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-2">
          Un enlace propio con tu menú, carrito y pago por transferencia. Los pedidos llegan a tu panel en tiempo real.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/r/burger-steak" className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-ink px-5 font-medium text-white transition-transform duration-150 active:scale-[0.98]">
            Ver un restaurante real <ArrowRight className="size-4" />
          </Link>
          <Link to="/admin" className="inline-flex h-12 items-center justify-center rounded-control border border-line-strong bg-surface px-5 font-medium text-ink">
            Panel del restaurante
          </Link>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <ol className="mx-auto grid max-w-5xl gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="bg-surface px-6 py-8">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-ink-3">0{i + 1}</span>
                <Icon className="size-5 text-ink" />
              </div>
              <h2 className="mt-4 font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm text-ink-2">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-ink-3 sm:px-6">
        <span>© {new Date().getFullYear()} CraftCode · FoodFlow</span>
        <Link to="/platform" className="hover:text-ink">Acceso CraftCode</Link>
      </footer>
    </main>
  );
}
