import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileText, ImageUp, Landmark, ShieldCheck, X } from 'lucide-react';
import { Button, CopyButton, Field, Input, Select, cx } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { money } from '../lib/money';
import { groupDigits } from '../lib/payments';
import { COMMON_BANKS, proofFromFile } from '../lib/banks';
import { compressImage } from '../lib/image';

const REASON_TONE = { not_found: 'warning', missing: 'info', used: 'danger', mismatch: 'danger', no_account: 'info', no_bank: 'info' };

/**
 * Paso de pago por transferencia: el cliente transfiere a la CLABE, sube su comprobante y
 * escribe la clave de rastreo. Se verifica contra el CEP de Banxico (cuenta + monto exactos);
 * al confirmarse, el pedido entra a la sucursal.
 */
export default function TransferPayment({ order, access, bank, restaurant, onVerified }) {
  const [banks, setBanks] = useState(COMMON_BANKS);
  const [issuer, setIssuer] = useState('');
  const [clave, setClave] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // {verified, reason, message}
  const [error, setError] = useState(null);
  const [fieldErr, setFieldErr] = useState({});
  const inputRef = useRef(null);

  useEffect(() => {
    let alive = true;
    api.listBanks?.().then((list) => {
      if (alive && list?.length) setBanks(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!file || file.type === 'application/pdf') return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Más usados primero, luego todos los de Banxico en orden alfabético.
  const { common, rest } = useMemo(() => {
    const commonCodes = new Set(COMMON_BANKS.map(([c]) => c));
    const names = Object.fromEntries(banks.map(([c, n]) => [c, n]));
    return {
      common: COMMON_BANKS.map(([c, n]) => [c, n]),
      rest: banks.filter(([c]) => !commonCodes.has(c)).sort((a, b) => a[1].localeCompare(b[1])).map(([c]) => [c, names[c]]),
    };
  }, [banks]);

  const amount = (order.total / 100).toFixed(2);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const key = clave.replace(/\s+/g, '').toUpperCase();
    const errs = {};
    if (!file && !key) errs.proof = 'Sube tu comprobante o escribe la clave de rastreo.';
    if (key && !/^[A-Z0-9]{6,30}$/.test(key)) errs.clave = 'La clave de rastreo tiene de 6 a 30 letras o números.';
    if (key && !issuer) errs.issuer = 'Elige el banco desde el que transferiste.';
    setFieldErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const proof = file ? await proofFromFile(file, compressImage) : null;
      const res = await api.verifyTransfer({ order_id: access.order_id, public_token: access.public_token, tracking_key: key || null, issuer_code: issuer || null, proof });
      setResult(res);
      if (file) setFile(null);
      if (res.verified) onVerified?.({ tracking_key: key, cep: res.cep ?? null });
    } catch (err) {
      setError(err?.message && !err.code ? err.message : errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const manual = result && !result.verified && ['missing', 'no_account', 'no_bank'].includes(result.reason);

  return (
    <section className="rounded-card bg-surface p-4 ring-1 ring-line" aria-labelledby="pay-title">
      <h2 id="pay-title" className="flex items-center gap-2 text-lg font-bold">
        <Landmark className="size-5 text-brand" /> Paga tu pedido
      </h2>

      <ol className="mt-3 space-y-4 text-sm">
        <li>
          <p className="font-semibold">1. Transfiere el monto exacto</p>
          <div className="mt-2 space-y-2 rounded-xl bg-sunken p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">Monto exacto</p>
                <p className="tabular text-xl font-extrabold">{money(order.total)}</p>
              </div>
              <CopyButton value={amount} label="Copiar" />
            </div>
            {bank?.clabe && (
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">CLABE {bank.bank_name ? `· ${bank.bank_name}` : ''}</p>
                  <p className="tabular font-mono text-[15px] font-semibold break-all">{groupDigits(bank.clabe, 3)}</p>
                </div>
                <CopyButton value={bank.clabe} />
              </div>
            )}
            {bank?.card_number && (
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">Tarjeta</p>
                  <p className="tabular truncate font-mono text-[15px] font-semibold">{groupDigits(bank.card_number)}</p>
                </div>
                <CopyButton value={bank.card_number} />
              </div>
            )}
            <p className="border-t border-line pt-2 text-xs text-ink-2">
              A nombre de <strong className="text-ink">{bank?.account_holder || restaurant.name}</strong>. En el concepto escribe{' '}
              <strong className="text-ink">PEDIDO {order.order_number}</strong>.
            </p>
          </div>
        </li>

        <li>
          <p className="font-semibold">2. Sube tu comprobante y la clave de rastreo</p>
          <form className="mt-2 space-y-3" onSubmit={submit} noValidate>
            <div>
              <input
                ref={inputRef}
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                aria-label="Comprobante de transferencia"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) {
                    setFile(f);
                    setFieldErr((x) => ({ ...x, proof: null }));
                  }
                }}
              />
              {file ? (
                <div className="flex items-center gap-3 rounded-xl bg-sunken p-2.5">
                  {preview ? (
                    <img src={preview} alt="Vista previa del comprobante" className="size-14 rounded-lg object-cover" />
                  ) : (
                    <span className="grid size-14 place-items-center rounded-lg bg-surface">
                      <FileText className="size-6 text-ink-2" />
                    </span>
                  )}
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">{file.name || 'Comprobante'}</p>
                  <Button size="iconSm" variant="ghost" aria-label="Quitar comprobante" onClick={() => setFile(null)}>
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className={cx(
                    'flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-4 text-sm font-semibold text-ink-2 hover:bg-sunken',
                    fieldErr.proof ? 'border-danger' : 'border-line-strong',
                  )}
                >
                  <ImageUp className="size-5" /> {result?.reason === 'missing' || result?.reason === 'not_found' ? 'Subir otro comprobante' : 'Subir comprobante (foto o PDF)'}
                </button>
              )}
              {fieldErr.proof && <p className="mt-1.5 text-xs font-medium text-danger">{fieldErr.proof}</p>}
            </div>

            <Field label="Clave de rastreo" error={fieldErr.clave} hint="Viene en tu comprobante como “Clave de rastreo” o “Rastreo”. Ej. MBAN01002412040012345678">
              {(p) => (
                <Input
                  {...p}
                  value={clave}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={40}
                  className="font-mono uppercase"
                  onChange={(e) => setClave(e.target.value)}
                />
              )}
            </Field>
            <Field label="¿Desde qué banco transferiste?" error={fieldErr.issuer}>
              {(p) => (
                <Select {...p} value={issuer} onChange={(e) => setIssuer(e.target.value)}>
                  <option value="">Elige tu banco</option>
                  <optgroup label="Más usados">
                    {common.map(([c, n]) => (
                      <option key={c} value={c}>
                        {n}
                      </option>
                    ))}
                  </optgroup>
                  {rest.length > 0 && (
                    <optgroup label="Todos los bancos">
                      {rest.map(([c, n]) => (
                        <option key={c} value={c}>
                          {n}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </Select>
              )}
            </Field>

            {result && !result.verified && (
              <p
                role="status"
                className={cx(
                  'rounded-xl p-3 text-sm',
                  REASON_TONE[result.reason] === 'danger' ? 'bg-danger-soft text-danger' : REASON_TONE[result.reason] === 'warning' ? 'bg-warning-soft text-warning' : 'bg-sunken text-ink-2',
                )}
              >
                {result.message}
                {manual && ' El restaurante ya puede ver tu comprobante y confirmará tu pago.'}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" block loading={busy}>
              <ShieldCheck className="size-5" />
              {result && !result.verified ? 'Verificar de nuevo' : 'Ya transferí · Verificar pago'}
            </Button>
            <p className="text-center text-xs text-ink-3">
              Verificamos tu pago directo con Banxico (SPEI): que llegó a esta cuenta y por {money(order.total)} exactos.
            </p>
          </form>
        </li>
      </ol>
    </section>
  );
}

/** Tarjeta de "pago confirmado" con los datos que regresó Banxico. */
export function VerifiedBadge({ trackingKey }) {
  return (
    <div className="flex items-start gap-3 rounded-card bg-success-soft p-4 text-sm text-success">
      <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-bold">Pago confirmado con Banxico</p>
        {trackingKey && <p className="mt-0.5 font-mono text-xs break-all">Clave de rastreo: {trackingKey}</p>}
      </div>
    </div>
  );
}
