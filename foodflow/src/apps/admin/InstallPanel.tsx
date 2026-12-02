import { useState, useSyncExternalStore } from 'react';
import { Download, Share, SquarePlus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { env, isNativeApp } from '@/lib/env';
import { canPromptInstall, isIos, isStandalone, promptInstall, subscribeInstall } from '@/lib/pwa';
import { Sheet } from '@/components/ui';

/**
 * "Instalar app del panel": en Android, tabletas y computadoras usa el aviso
 * nativo del navegador; en iPhone/iPad explica "Agregar a inicio".
 * Ya instalada (abierta como app) no se muestra.
 */
export function InstallPanel({ variant }: { variant: 'sidebar' | 'menu' | 'chip' }) {
  const can = useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
  const [help, setHelp] = useState(false);
  if (isStandalone() || isNativeApp()) return null;
  const ios = isIos();
  if (!can && !ios) return null;

  const onClick = async () => {
    if (can) {
      if (await promptInstall()) toast.success('Panel instalado como app');
    } else setHelp(true);
  };

  const cls = {
    sidebar: 'flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-sm font-medium text-ink hover:bg-sunken',
    menu: 'flex h-12 w-full items-center gap-3 rounded-control px-3 text-[15px] font-medium hover:bg-sunken',
    chip: 'inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-medium',
  }[variant];

  return (
    <>
      <button type="button" onClick={onClick} className={cn(cls)}>
        <Download className={variant === 'menu' ? 'size-5 text-ink-2' : 'size-4'} />
        <span className={variant === 'chip' ? 'hidden sm:inline' : undefined}>Instalar app del panel</span>
      </button>
      <Sheet open={help} onClose={() => setHelp(false)} title="Instalar el panel en tu iPhone o iPad">
        <ol className="space-y-4 px-5 py-5 text-[15px]">
          <li className="flex items-start gap-3"><Step n={1} /><span>Abre esta página en <b>Safari</b> y toca <Share className="inline size-4 align-[-2px]" /> <b>Compartir</b>.</span></li>
          <li className="flex items-start gap-3"><Step n={2} /><span>Elige <SquarePlus className="inline size-4 align-[-2px]" /> <b>Agregar a inicio</b>.</span></li>
          <li className="flex items-start gap-3"><Step n={3} /><span>Toca <b>Agregar</b>. Aparece como “{env.appName === 'FoodFlow' ? 'FoodFlow' : `Panel ${env.appName}`}”.</span></li>
        </ol>
        <p className="px-5 pb-6 text-sm text-ink-2">Ábrela desde ese ícono. Para escuchar los pedidos nuevos, deja el panel abierto en pantalla.</p>
      </Sheet>
    </>
  );
}

function Step({ n }: { n: number }) {
  return <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sunken text-xs font-semibold">{n}</span>;
}
