import { useState } from 'react';
import { ExternalLink, FileSearch, ShieldCheck, ShieldX } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { bankName } from '../lib/banks';
import { Badge, Button, Textarea, useToast } from '../components/ui';

const CEP_LABEL = {
  verified: { tone: 'success', text: '✅ Verificado con Banxico: el dinero llegó a tu cuenta por el monto exacto.' },
  not_found: { tone: 'warning', text: 'Banxico todavía no muestra esa transferencia (o la clave/banco no coinciden). Revisa tu banca antes de aprobar.' },
  mismatch: { tone: 'danger', text: 'La transferencia existe pero la cuenta o el monto NO coinciden con el pedido.' },
  used: { tone: 'danger', text: 'Esa clave de rastreo ya pagó otro pedido.' },
  error: { tone: 'info', text: 'No se pudo verificar automáticamente (revisa la CLABE en Ajustes). Compara el comprobante con tu banca.' },
};

/** Revisión del pago por transferencia dentro del detalle del pedido. */
export default function PaymentReview({ order, closed }) {
  const toast = useToast();
  const [opening, setOpening] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const p = order.payment ?? {};
  const cep = p.cep_data ?? null;
  const info = CEP_LABEL[p.cep_status];
  const key = p.tracking_key || p.claimed_tracking_key;

  const openProof = async () => {
    // Se abre la pestaña en el mismo clic (si no, el navegador la bloquea).
    const w = window.open('', '_blank');
    setOpening(true);
    try {
      const url = await api.getProofUrl(p.proof_path);
      if (w) w.location.href = url;
      else window.location.href = url;
    } catch (e) {
      w?.close();
      toast(errorMessage(e), 'danger');
    } finally {
      setOpening(false);
    }
  };

  const reject = async () => {
    if (!note.trim()) return toast('Escribe el motivo del rechazo.', 'danger');
    setBusy(true);
    try {
      await api.setPaymentStatus(order.id, 'rejected', note.trim());
      toast(`Pago del #${order.order_number} rechazado`);
      setRejecting(false);
      setNote('');
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-xl bg-sunken p-3" aria-label="Pago por transferencia">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-semibold">
          <ShieldCheck className="size-4" /> Transferencia
        </p>
        {p.verify_attempts > 0 && <Badge>{p.verify_attempts} {p.verify_attempts === 1 ? 'intento' : 'intentos'}</Badge>}
      </div>

      {!p.proof_path && !key && order.payment_status === 'pending' && (
        <p className="text-ink-2">El cliente aún no sube comprobante. Si ya ves el dinero en tu banca puedes confirmar el pago manualmente.</p>
      )}
      {info && <p className={info.tone === 'success' ? 'font-medium text-success' : info.tone === 'danger' ? 'font-medium text-danger' : 'text-warning'}>{info.text}</p>}
      {p.rejection_reason && order.payment_status === 'rejected' && <p className="text-danger">Rechazado: {p.rejection_reason}</p>}

      {(key || p.issuer_bank || cep) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {key && (
            <>
              <dt className="text-ink-3">Clave de rastreo</dt>
              <dd className="font-mono break-all">{key}</dd>
            </>
          )}
          {p.issuer_bank && (
            <>
              <dt className="text-ink-3">Banco del cliente</dt>
              <dd>{bankName(p.issuer_bank)}</dd>
            </>
          )}
          {cep?.ordenante_nombre && (
            <>
              <dt className="text-ink-3">Pagó</dt>
              <dd>{cep.ordenante_nombre}</dd>
            </>
          )}
          {cep?.monto && (
            <>
              <dt className="text-ink-3">Monto (Banxico)</dt>
              <dd className="tabular">${cep.monto}</dd>
            </>
          )}
          {cep?.beneficiario_cuenta && (
            <>
              <dt className="text-ink-3">Llegó a</dt>
              <dd className="font-mono">{cep.beneficiario_cuenta}</dd>
            </>
          )}
          {cep?.fecha_operacion && (
            <>
              <dt className="text-ink-3">Fecha</dt>
              <dd>
                {cep.fecha_operacion} {cep.hora ?? ''}
              </dd>
            </>
          )}
        </dl>
      )}

      <div className="flex flex-wrap gap-2">
        {p.proof_path && (
          <Button size="sm" variant="secondary" loading={opening} onClick={openProof}>
            <FileSearch className="size-4" /> Ver comprobante <ExternalLink className="size-3" />
          </Button>
        )}
        {!closed && order.payment_status === 'pending' && (p.proof_path || key) && !rejecting && (
          <Button size="sm" variant="ghost" onClick={() => setRejecting(true)}>
            <ShieldX className="size-4" /> Rechazar pago
          </Button>
        )}
      </div>

      {rejecting && (
        <div className="space-y-2">
          <Textarea rows={2} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Motivo (ej. el monto no coincide)" aria-label="Motivo del rechazo" />
          <div className="flex gap-2">
            <Button size="sm" variant="danger" loading={busy} onClick={reject}>
              Rechazar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
              Volver
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
