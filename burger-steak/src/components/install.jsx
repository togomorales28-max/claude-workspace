import { useEffect, useState } from 'react';
import { asset } from '../lib/base';
import { Download, EllipsisVertical, MonitorDown, PlusSquare, RefreshCw, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { applyUpdate, useInstall, useOnline } from '../lib/pwa';
import { Button, CopyButton, Sheet, cx, useToast } from './ui';

export const APPS = {
  store: {
    name: 'Burger Steak',
    icon: asset('/icons/icon-192.png'),
    path: '/',
    tagline: 'Pide tus hamburguesas en 2 toques, sin descargar nada de la tienda de apps.',
  },
  panel: {
    name: 'Panel Burger Steak',
    icon: asset('/icons/panel-192.png'),
    path: '/admin',
    tagline: 'Recibe pedidos con alerta, controla la cocina y el menú desde tu celular o tablet.',
  },
};

const DISMISS_KEY = (target) => `bs.install.dismissed.${target}`;

/** Pasos manuales según sistema y navegador. */
export function installSteps({ os, browser, inApp }, appName) {
  if (inApp)
    return {
      title: 'Abre este enlace en tu navegador',
      steps: [
        { icon: EllipsisVertical, text: 'Toca el menú (⋮ o ···) de esta ventana.' },
        { icon: Smartphone, text: os === 'ios' ? 'Elige “Abrir en Safari”.' : 'Elige “Abrir en Chrome” o “Abrir en el navegador”.' },
        { icon: Download, text: 'Ahí podrás instalar la app.' },
      ],
      copyLink: true,
    };
  if (os === 'ios')
    return {
      title: browser === 'safari' ? 'Instalar en iPhone / iPad' : 'Instalar en iPhone / iPad',
      steps: [
        { icon: Share, text: browser === 'safari' ? 'Toca el botón Compartir (cuadro con flecha ↑) abajo en Safari.' : 'Toca el botón Compartir (↑) en la barra de direcciones.' },
        { icon: PlusSquare, text: 'Desliza y elige “Agregar a pantalla de inicio”.' },
        { icon: Download, text: `Toca “Agregar”. Listo: “${appName}” aparece junto a tus apps.` },
      ],
      note: browser === 'ios-other' ? 'Si no ves la opción, abre este enlace en Safari.' : null,
    };
  if (os === 'android')
    return {
      title: 'Instalar en Android',
      steps:
        browser === 'samsung'
          ? [
              { icon: EllipsisVertical, text: 'Toca el menú (≡) abajo a la derecha.' },
              { icon: PlusSquare, text: 'Elige “Agregar página a” → “Pantalla de inicio”.' },
              { icon: Download, text: `Confirma con “Agregar”. “${appName}” queda en tus apps.` },
            ]
          : [
              { icon: EllipsisVertical, text: 'Toca el menú (⋮) arriba a la derecha de Chrome.' },
              { icon: Download, text: 'Elige “Instalar app” (o “Agregar a pantalla principal”).' },
              { icon: PlusSquare, text: `Confirma con “Instalar”. “${appName}” queda en tus apps.` },
            ],
    };
  return {
    title: 'Instalar en tu computadora',
    steps: [
      { icon: MonitorDown, text: 'En Chrome o Edge, toca el ícono de instalar (⊕) a la derecha de la barra de direcciones.' },
      { icon: EllipsisVertical, text: 'O abre el menú (⋮) → “Transmitir, guardar y compartir” → “Instalar página como app”.' },
      { icon: Download, text: `Confirma con “Instalar”. ${appName} se abre en su propia ventana.` },
    ],
    note: browser === 'safari' ? 'En Safari para Mac: menú Archivo → “Agregar al Dock”.' : browser === 'firefox' ? 'Firefox de escritorio no instala apps web: usa Chrome o Edge.' : null,
  };
}

export function InstallSteps({ target = 'store' }) {
  const install = useInstall();
  const app = APPS[target];
  const { title, steps, note, copyLink } = installSteps(install, app.name);
  return (
    <div>
      <p className="text-sm font-bold">{title}</p>
      <ol className="mt-3 space-y-2.5">
        {steps.map((s, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-ink">
              <s.icon className="size-4" />
            </span>
            <span className="pt-1 text-sm leading-snug">
              <span className="mr-1 font-bold">{i + 1}.</span>
              {s.text}
            </span>
          </li>
        ))}
      </ol>
      {note && <p className="mt-3 rounded-control bg-sunken px-3 py-2 text-xs text-ink-2">{note}</p>}
      {copyLink && (
        <div className="mt-3 flex items-center gap-2 rounded-control bg-sunken p-2 pl-3">
          <span className="min-w-0 flex-1 truncate text-xs text-ink-2">{window.location.origin + app.path}</span>
          <CopyButton value={window.location.origin + app.path} label="Copiar enlace" />
        </div>
      )}
    </div>
  );
}

export function InstallSheet({ open, onClose, target = 'store' }) {
  const app = APPS[target];
  return (
    <Sheet open={open} onClose={onClose} title={`Instalar ${app.name}`}>
      <div className="space-y-5 p-5">
        <div className="flex items-center gap-3">
          <img src={app.icon} alt="" className="size-14 rounded-2xl shadow-md" />
          <p className="text-sm text-ink-2">{app.tagline}</p>
        </div>
        <InstallSteps target={target} />
        <p className="text-xs text-ink-3">No ocupa espacio como una app normal, se actualiza sola y no necesitas Play Store ni App Store.</p>
      </div>
    </Sheet>
  );
}

/** Instala con un clic cuando el navegador lo permite; si no, muestra los pasos. Se oculta si ya está instalada. */
export function useInstallAction(target) {
  const install = useInstall();
  const toast = useToast();
  const [sheet, setSheet] = useState(false);
  const run = async () => {
    if (install.canPrompt) {
      const r = await install.prompt();
      if (r === 'accepted') toast('¡Listo! Encuéntrala en tu pantalla de inicio', 'success');
      return;
    }
    setSheet(true);
  };
  const sheetEl = <InstallSheet open={sheet} onClose={() => setSheet(false)} target={target} />;
  return { install, run, sheetEl, visible: !install.installed && (install.canPrompt || install.needsManual) };
}

export function InstallButton({ target = 'store', label = 'Instalar app', variant = 'secondary', size = 'sm', className, iconOnly }) {
  const { run, sheetEl, visible } = useInstallAction(target);
  if (!visible) return null;
  return (
    <>
      <Button variant={variant} size={iconOnly ? 'iconSm' : size} onClick={run} className={className} aria-label={iconOnly ? label : undefined} title={label}>
        <Download className="size-4" />
        {!iconOnly && label}
      </Button>
      {sheetEl}
    </>
  );
}

/** Banner discreto que invita a instalar; se puede cerrar (vuelve a los 14 días). */
export function InstallBanner({ target = 'store', className, tone = 'light' }) {
  const { install, run, sheetEl, visible } = useInstallAction(target);
  const [dismissed, setDismissed] = useState(() => {
    try {
      const at = Number(localStorage.getItem(DISMISS_KEY(target)) || 0);
      return Date.now() - at < 14 * 86400_000;
    } catch {
      return false;
    }
  });
  if (!visible || dismissed) return null;
  // En escritorio solo se ofrece si el navegador soporta instalar con un clic.
  if (install.os === 'desktop' && !install.canPrompt) return null;
  const app = APPS[target];
  const close = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY(target), String(Date.now()));
    } catch {
      /* sin almacenamiento */
    }
  };
  return (
    <>
      <div className={cx('flex items-center gap-3 rounded-card p-3 animate-pop', tone === 'dark' ? 'bg-ink text-white' : 'bg-surface ring-1 ring-line', className)}>
        <img src={app.icon} alt="" className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight">Instala la app de {target === 'panel' ? 'tu panel' : app.name}</p>
          <p className={cx('mt-0.5 text-xs leading-snug', tone === 'dark' ? 'text-white/70' : 'text-ink-2')}>
            {target === 'panel' ? 'Pantalla completa y alertas de pedidos nuevos.' : 'Pide más rápido desde tu pantalla de inicio.'}
          </p>
        </div>
        <Button size="sm" variant={tone === 'dark' ? 'primary' : 'dark'} onClick={run}>
          Instalar
        </Button>
        <button type="button" onClick={close} className={cx('grid size-7 shrink-0 place-items-center rounded-full', tone === 'dark' ? 'text-white/60 hover:bg-white/10' : 'text-ink-3 hover:bg-sunken')} aria-label="No por ahora">
          <X className="size-4" />
        </button>
      </div>
      {sheetEl}
    </>
  );
}

/** Aviso global: versión nueva disponible / sin conexión. */
export function AppStatusBar() {
  const { updateReady } = useInstall();
  const online = useOnline();
  const [wasOffline, setWasOffline] = useState(false);
  useEffect(() => {
    if (!online) setWasOffline(true);
    else if (wasOffline) {
      const t = window.setTimeout(() => setWasOffline(false), 2500);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [online, wasOffline]);

  if (!online || wasOffline)
    return (
      <div role="status" className={cx('fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-[55] mx-auto flex w-fit max-w-[calc(100%-1.5rem)] animate-pop items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-lg', online ? 'bg-success text-white' : 'bg-ink text-white')}>
        {online ? '✓ Conexión recuperada' : (<><WifiOff className="size-4" /> Sin conexión. Reintentando…</>)}
      </div>
    );
  if (updateReady)
    return (
      <div role="status" className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-[55] mx-auto flex w-fit max-w-[calc(100%-1.5rem)] animate-pop items-center gap-3 rounded-full bg-ink py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg">
        <span className="font-semibold">Hay una versión nueva</span>
        <button type="button" onClick={applyUpdate} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 font-bold text-ink">
          <RefreshCw className="size-3.5" /> Actualizar
        </button>
      </div>
    );
  return null;
}
