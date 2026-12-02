import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { storeUrl } from '@/lib/env';
import { Button } from '@/components/ui';
import { useRestaurant } from './context';

export function SharePage() {
  const { restaurant } = useRestaurant();
  const url = storeUrl(restaurant) ?? '';
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111110', light: '#ffffff' } }).then(setQr).catch(() => setQr(null));
  }, [url]);

  const texts = [
    { title: 'Respuesta automática de WhatsApp Business', hint: 'Ajustes de la empresa → Mensaje de bienvenida / Mensaje de ausencia.',
      text: `¡Hola! Gracias por escribir a ${restaurant.name} 🍔\nHaz tu pedido aquí y paga por transferencia, sin descargar nada:\n${url}` },
    { title: 'Publicación para Facebook e Instagram', hint: 'Fíjala en tu perfil y pon el enlace en tu biografía.',
      text: `¡Ya puedes pedir en línea! 📲 Ve el menú, arma tu pedido y paga por transferencia desde tu celular.\n👉 ${url}` },
    { title: 'Perfil de Google Maps', hint: 'Perfil de empresa de Google → Editar perfil → Sitio web y Enlace para pedidos.', text: url },
  ];

  const download = () => {
    if (!qr) return;
    const a = document.createElement('a');
    a.href = qr;
    a.download = `qr-${restaurant.slug}.png`;
    a.click();
  };

  if (!url) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-5 lg:px-8">
        <h1 className="text-xl font-semibold tracking-tight">Compartir tu tienda</h1>
        <div className="mt-5 rounded-panel border border-warning bg-warning-soft p-5 text-sm text-warning">
          <p className="font-semibold">Falta la dirección de tu tienda</p>
          <p className="mt-1">Escribe en Ajustes → Información la dirección donde tus clientes piden (por ejemplo, la de Netlify). Con ella se generan el QR y los textos.</p>
          <Link to="../ajustes" relative="path" className="mt-3 inline-flex h-9 items-center rounded-control bg-ink px-3 font-medium text-white">Ir a Ajustes</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-5 lg:px-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Compartir tu tienda</h1>
        <p className="text-sm text-ink-3">Tus clientes no instalan nada: abren el enlace o escanean el código y piden desde el navegador de su celular (iPhone o Android).</p>
      </div>

      <section className="rounded-panel border border-line bg-surface p-5">
        <h2 className="font-semibold">Enlace de tu tienda</h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <code className="flex-1 truncate rounded-control bg-sunken px-3 py-2.5 font-mono text-sm">{url}</code>
          <CopyButton text={url} label="Copiar enlace" />
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-control border border-line-strong px-4 text-sm font-medium"><ExternalLink className="size-4" /> Abrir</a>
        </div>
      </section>

      <section className="grid gap-5 rounded-panel border border-line bg-surface p-5 sm:grid-cols-[200px_1fr]">
        <div className="grid aspect-square place-items-center rounded-control border border-line bg-white p-2">
          {qr ? <img src={qr} alt={`Código QR para ${url}`} className="size-full" /> : <span className="text-sm text-ink-3">Generando…</span>}
        </div>
        <div>
          <h2 className="font-semibold">Código QR</h2>
          <p className="mt-1 text-sm text-ink-2">Imprímelo en el mostrador, las mesas, las bolsas de entrega y tus volantes. Al escanearlo con la cámara se abre tu menú.</p>
          <Button className="mt-4" onClick={download} disabled={!qr}><Download className="size-4" /> Descargar PNG</Button>
        </div>
      </section>

      {texts.map((t) => (
        <section key={t.title} className="rounded-panel border border-line bg-surface p-5">
          <h2 className="font-semibold">{t.title}</h2>
          <p className="text-sm text-ink-3">{t.hint}</p>
          <pre className="mt-3 rounded-control bg-sunken p-3 font-sans text-sm whitespace-pre-wrap">{t.text}</pre>
          <div className="mt-3"><CopyButton text={t.text} label="Copiar texto" /></div>
        </section>
      ))}
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button variant="secondary" onClick={async () => {
      try {
        await navigator.clipboard.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 1500);
      } catch {
        toast.error('No se pudo copiar.');
      }
    }}>
      {done ? <Check className="size-4" /> : <Copy className="size-4" />} {done ? 'Copiado' : label}
    </Button>
  );
}
