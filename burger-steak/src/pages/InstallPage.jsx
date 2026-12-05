import { useEffect, useState } from 'react';
import { asset } from '../lib/base';
import { Link } from 'react-router-dom';
import { BellRing, Check, ChevronDown, Download, Maximize2, RefreshCw, Zap } from 'lucide-react';
import QRCode from 'qrcode';
import { APPS, InstallSteps, installSteps } from '../components/install';
import { useInstall } from '../lib/pwa';
import { Button, CopyButton, cx, useDocumentTitle, useToast } from '../components/ui';

const BENEFITS = {
  store: [
    { icon: Zap, title: 'Más rápido', text: 'Abre el menú desde tu pantalla de inicio, sin buscar el enlace.' },
    { icon: Maximize2, title: 'Pantalla completa', text: 'Sin barras del navegador, como cualquier app.' },
    { icon: RefreshCw, title: 'Siempre al día', text: 'Se actualiza sola. No ocupa espacio como una app de tienda.' },
  ],
  panel: [
    { icon: BellRing, title: 'Alertas de pedidos', text: 'Sonido, vibración y notificación cuando entra un pedido.' },
    { icon: Maximize2, title: 'Pantalla completa', text: 'Ideal para la tablet de la cocina, con pantalla siempre encendida.' },
    { icon: RefreshCw, title: 'Sin Play Store', text: 'Funciona en Android, iPhone y computadora. Se actualiza sola.' },
  ],
};

const OTHER = [
  { key: 'ios', label: 'iPhone / iPad (Safari)', platform: { os: 'ios', browser: 'safari' } },
  { key: 'android', label: 'Android (Chrome)', platform: { os: 'android', browser: 'chrome' } },
  { key: 'samsung', label: 'Android (Samsung Internet)', platform: { os: 'android', browser: 'samsung' } },
  { key: 'desktop', label: 'Computadora (Chrome / Edge)', platform: { os: 'desktop', browser: 'chrome' } },
];

export default function InstallPage({ target = 'store' }) {
  const app = APPS[target];
  const install = useInstall();
  const toast = useToast();
  const [qr, setQr] = useState(null);
  const [openOther, setOpenOther] = useState(null);
  const link = window.location.origin + asset(target === 'panel' ? '/admin/instalar' : '/instalar');
  useDocumentTitle(`Instalar ${app.name}`, target === 'panel' ? '#111110' : undefined);

  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: '#111110', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [link]);

  const doInstall = async () => {
    const r = await install.prompt();
    if (r === 'accepted') toast('¡Instalada! Búscala en tu pantalla de inicio', 'success');
  };

  return (
    <main data-surface={target === 'panel' ? 'panel' : undefined} className="min-h-dvh bg-canvas">
      <header className={cx('relative overflow-hidden px-4 pt-[max(2.5rem,env(safe-area-inset-top))] pb-10 text-white', 'bg-ink')}>
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_15%_0%,#c8102e_0%,transparent_65%)] opacity-70" />
        <div className="relative mx-auto max-w-xl text-center">
          <img src={app.icon.replace('192', '512')} alt="" className="mx-auto size-24 rounded-[1.75rem] shadow-2xl ring-4 ring-white/10" />
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight">{app.name}</h1>
          <p className="mx-auto mt-2 max-w-md text-white/75">{app.tagline}</p>

          <div className="mt-6">
            {install.installed ? (
              <div className="inline-flex flex-col items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-success px-4 py-2 font-semibold">
                  <Check className="size-4" /> Ya está instalada en este dispositivo
                </span>
                <Link to={app.path} className="font-semibold text-white underline underline-offset-4">
                  Abrir {app.name}
                </Link>
              </div>
            ) : install.canPrompt ? (
              <Button size="lg" onClick={doInstall} className="h-14 px-8 text-lg shadow-xl">
                <Download className="size-5" /> Instalar ahora
              </Button>
            ) : (
              <p className="text-sm font-semibold text-white/90">Sigue estos 3 pasos ↓</p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 py-6">
        {!install.installed && !install.canPrompt && (
          <section className="rounded-card bg-surface p-5 ring-1 ring-line">
            <InstallSteps target={target} />
          </section>
        )}

        <section className="grid gap-3 sm:grid-cols-3">
          {BENEFITS[target].map((b) => (
            <div key={b.title} className="rounded-card bg-surface p-4 ring-1 ring-line">
              <b.icon className="size-5 text-brand" />
              <p className="mt-2 text-sm font-bold">{b.title}</p>
              <p className="mt-0.5 text-xs leading-snug text-ink-2">{b.text}</p>
            </div>
          ))}
        </section>

        <section className="rounded-card bg-surface p-5 ring-1 ring-line">
          <h2 className="font-bold">Instalar en otro dispositivo</h2>
          <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            {qr && <img src={qr} alt={`Código QR para abrir ${link}`} className="size-40 shrink-0 rounded-xl ring-1 ring-line" />}
            <div className="min-w-0 flex-1 space-y-3 text-sm">
              <p className="text-ink-2">Escanea el código con la cámara del celular o comparte este enlace:</p>
              <div className="flex items-center gap-2 rounded-control bg-sunken p-2 pl-3">
                <span className="min-w-0 flex-1 truncate text-xs font-medium">{link}</span>
                <CopyButton value={link} label="Copiar" />
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
          <h2 className="px-5 pt-4 pb-2 font-bold">Instrucciones por dispositivo</h2>
          {OTHER.map((o) => {
            const info = installSteps(o.platform, app.name);
            const isOpen = openOther === o.key;
            return (
              <div key={o.key} className="border-t border-line">
                <button type="button" onClick={() => setOpenOther(isOpen ? null : o.key)} className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold hover:bg-sunken" aria-expanded={isOpen}>
                  {o.label}
                  <ChevronDown className={cx('size-4 text-ink-3 transition-transform', isOpen && 'rotate-180')} />
                </button>
                {isOpen && (
                  <ol className="space-y-2 px-5 pb-4 text-sm">
                    {info.steps.map((s, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-bold">{i + 1}.</span>
                        <span>{s.text}</span>
                      </li>
                    ))}
                    {info.note && <li className="text-xs text-ink-3">{info.note}</li>}
                  </ol>
                )}
              </div>
            );
          })}
        </section>

        <p className="text-center text-sm">
          {target === 'panel' ? (
            <Link to="/instalar" className="font-semibold text-brand underline-offset-4 hover:underline">
              ¿Buscas la app para pedir? Instálala aquí
            </Link>
          ) : (
            <Link to="/admin/instalar" className="font-semibold text-ink-2 underline-offset-4 hover:underline">
              ¿Tienes un restaurante? Instala el panel
            </Link>
          )}
        </p>
        <p className="text-center">
          <Link to={app.path} className="text-sm text-ink-3 underline-offset-4 hover:underline">
            Continuar en el navegador
          </Link>
        </p>
      </div>
    </main>
  );
}
