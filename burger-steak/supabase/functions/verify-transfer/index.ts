// Edge function `verify-transfer` (Burger Steak).
// El cliente pagó por transferencia: sube su comprobante y la clave de rastreo.
// Se consulta el CEP de Banxico (Comprobante Electrónico de Pago, SPEI) con:
//   fecha + clave de rastreo + banco emisor + banco receptor + CLABE del restaurante + monto exacto.
// Si Banxico confirma la operación, el dinero SÍ llegó a la cuenta: se aprueba el pago y el pedido
// entra a la sucursal (el panel suena). Si no, queda el comprobante para revisión manual.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.47.10';
import { z } from 'npm:zod@3.25.76';

const ALLOWED = (Deno.env.get('ALLOWED_ORIGINS') ?? '*').split(',').map((s) => s.trim()).filter(Boolean);
const BANXICO = 'https://www.banxico.org.mx/cep';
const MAX_ATTEMPTS = 20;
const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const PROOF_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes('*') ? '*' : ALLOWED.includes(origin) ? origin : ALLOWED[0] ?? '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const fail = (req: Request, status: number, code: string, message: string) => json(req, status, { error: { code, message } });

function admin(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/* ---------------------------------------------------- instituciones SPEI */

let banksCache: { at: number; list: [string, string][] } | null = null;
async function institutions(): Promise<[string, string][]> {
  if (banksCache && Date.now() - banksCache.at < 6 * 3600_000) return banksCache.list;
  const d = new Date();
  const fecha = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const r = await fetch(`${BANXICO}/instituciones.do?fecha=${fecha}`);
  const data = await r.json();
  banksCache = { at: Date.now(), list: data.instituciones ?? [] };
  return banksCache.list;
}

/** Banco receptor a partir de los 3 primeros dígitos de la CLABE (ej. 012 → 40012 BBVA). */
async function receiverFromClabe(clabe: string): Promise<[string, string] | null> {
  const prefix = clabe.slice(0, 3);
  const list = await institutions();
  return list.find(([code]) => code.length >= 5 && code.slice(-3) === prefix) ?? null;
}

/* ------------------------------------------------------------- CEP Banxico */

const cookieOf = (h: Headers) =>
  (h.get('set-cookie') ?? '')
    .split(/,(?=\s*[^ ;=]+=)/)
    .map((c) => c.split(';')[0].trim())
    .filter(Boolean);

const attr = (xml: string, tag: string, name: string) => {
  const el = xml.match(new RegExp(`<${tag}\\b[^>]*>`, 'i'))?.[0] ?? '';
  return el.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1] ?? null;
};

type CepResult = { found: false } | { found: true; data: Record<string, string | null> };

async function consultaCep(p: { fecha: string; clave: string; emisor: string; receptor: string; cuenta: string; monto: string }): Promise<CepResult> {
  const r0 = await fetch(`${BANXICO}/`);
  await r0.text();
  const cookies = cookieOf(r0.headers);
  const form = new URLSearchParams({
    tipoCriterio: 'T',
    fecha: p.fecha,
    criterio: p.clave,
    emisor: p.emisor,
    receptor: p.receptor,
    cuenta: p.cuenta,
    monto: p.monto,
    captcha: 'c',
    tipoConsulta: '1',
  });
  const r1 = await fetch(`${BANXICO}/valida.do`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies.join('; ') },
    body: form,
  });
  const html = await r1.text();
  if (!r1.ok) throw new Error(`Banxico respondió ${r1.status}`);
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (/operaci[oó]n no encontrada|no ha recibido una orden de pago|Lo sentimos/i.test(text)) return { found: false };

  // Encontrada: se descarga el XML del CEP para guardar los detalles.
  const all = [...cookies, ...cookieOf(r1.headers)].join('; ');
  let data: Record<string, string | null> = { estado: 'encontrada' };
  try {
    const r2 = await fetch(`${BANXICO}/descarga.do?formato=XML`, { headers: { Cookie: all } });
    const xml = await r2.text();
    if (r2.ok && /<SPEI_Tercero/i.test(xml)) {
      data = {
        estado: 'liquidada',
        fecha_operacion: attr(xml, 'SPEI_Tercero', 'FechaOperacion'),
        hora: attr(xml, 'SPEI_Tercero', 'Hora'),
        clave_rastreo: attr(xml, 'SPEI_Tercero', 'ClaveRastreo') ?? attr(xml, 'SPEI_Tercero', 'claveRastreo'),
        beneficiario_nombre: attr(xml, 'Beneficiario', 'Nombre'),
        beneficiario_cuenta: attr(xml, 'Beneficiario', 'Cuenta'),
        beneficiario_banco: attr(xml, 'Beneficiario', 'BancoReceptor'),
        monto: attr(xml, 'Beneficiario', 'MontoPago'),
        concepto: attr(xml, 'Beneficiario', 'Concepto'),
        ordenante_nombre: attr(xml, 'Ordenante', 'Nombre'),
        ordenante_banco: attr(xml, 'Ordenante', 'BancoEmisor'),
        ordenante_cuenta: attr(xml, 'Ordenante', 'Cuenta'),
      };
    }
  } catch {
    /* El XML es opcional: la consulta ya filtró por cuenta y monto exactos. */
  }
  return { found: true, data };
}

/** Fecha dd-mm-aaaa en la hora de la Ciudad de México (SPEI opera en esa zona). */
function cdmxDate(d: Date) {
  const parts = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('day')}-${get('month')}-${get('year')}`;
}

/* ------------------------------------------------------------------ main */

const Body = z.object({
  order_id: z.string().uuid(),
  public_token: z.string().uuid(),
  tracking_key: z
    .string()
    .transform((s) => s.replace(/\s+/g, '').toUpperCase())
    .refine((s) => /^[A-Z0-9]{6,30}$/.test(s), 'La clave de rastreo tiene de 6 a 30 letras o números, sin espacios.')
    .optional()
    .nullable(),
  issuer_code: z.string().regex(/^\d{4,5}$/, 'Elige el banco desde el que transferiste.').optional().nullable(),
  proof: z
    .object({ type: z.string(), base64: z.string().max(Math.ceil((MAX_PROOF_BYTES * 4) / 3) + 16) })
    .optional()
    .nullable(),
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return fail(req, 405, 'METHOD', 'Método no permitido.');
  try {
    const raw = await req.json().catch(() => null);
    if (raw?.action === 'banks') return json(req, 200, { banks: await institutions() });

    const parsed = Body.safeParse(raw);
    if (!parsed.success) return fail(req, 422, 'VALIDATION', parsed.error.issues[0]?.message ?? 'Datos inválidos.');
    const body = parsed.data;
    const db = admin();

    const { data: order } = await db
      .from('orders')
      .select('id, restaurant_id, order_number, public_token, status, payment_method, payment_status, total, created_at')
      .eq('id', body.order_id)
      .maybeSingle();
    if (!order || order.public_token !== body.public_token) return fail(req, 404, 'NOT_FOUND', 'No encontramos tu pedido.');
    if (order.payment_method !== 'transfer') return fail(req, 422, 'NOT_TRANSFER', 'Este pedido no es por transferencia.');
    if (order.status === 'cancelled') return fail(req, 422, 'CANCELLED', 'Este pedido fue cancelado.');
    if (order.payment_status === 'approved') return json(req, 200, { verified: true, already: true, order_number: order.order_number });

    const { data: pay } = await db.from('payments').select('*').eq('order_id', order.id).single();
    if (pay.verify_attempts >= MAX_ATTEMPTS) return fail(req, 429, 'TOO_MANY', 'Demasiados intentos. El restaurante revisará tu comprobante.');

    // 1) Comprobante (opcional, pero se guarda para revisión manual).
    const patch: Record<string, unknown> = { verify_attempts: pay.verify_attempts + 1 };
    if (body.proof) {
      const ext = PROOF_TYPES[body.proof.type];
      if (!ext) return fail(req, 422, 'BAD_TYPE', 'El comprobante debe ser foto (JPG, PNG, WEBP) o PDF.');
      const bytes = Uint8Array.from(atob(body.proof.base64.replace(/^data:[^,]+,/, '')), (c) => c.charCodeAt(0));
      if (bytes.length > MAX_PROOF_BYTES) return fail(req, 413, 'TOO_LARGE', 'El comprobante pesa más de 5 MB.');
      const path = `${order.restaurant_id}/${order.id}/${crypto.randomUUID()}.${ext}`;
      const up = await db.storage.from('payment-proofs').upload(path, bytes, { contentType: body.proof.type, upsert: false });
      if (up.error) throw up.error;
      Object.assign(patch, { proof_path: path, proof_uploaded_at: new Date().toISOString(), proof_uploads: (pay.proof_uploads ?? 0) + 1 });
    }
    if (body.tracking_key) patch.claimed_tracking_key = body.tracking_key;
    if (body.issuer_code) patch.issuer_bank = body.issuer_code;

    const clave = body.tracking_key ?? pay.claimed_tracking_key;
    const emisor = body.issuer_code ?? pay.issuer_bank;
    const touchOrder = () => db.from('orders').update({ updated_at: new Date().toISOString() }).eq('id', order.id);

    if (!clave || !emisor) {
      await db.from('payments').update(patch).eq('id', pay.id);
      await touchOrder();
      return json(req, 200, { verified: false, reason: 'missing', message: 'Recibimos tu comprobante. Falta la clave de rastreo y el banco para verificarlo automáticamente.' });
    }

    // 2) Reutilización: la misma transferencia no puede pagar dos pedidos.
    const { data: dup } = await db
      .from('payments')
      .select('id')
      .eq('restaurant_id', order.restaurant_id)
      .eq('tracking_key', clave)
      .neq('id', pay.id)
      .maybeSingle();
    if (dup) {
      await db.from('payments').update({ ...patch, cep_status: 'used', cep_checked_at: new Date().toISOString() }).eq('id', pay.id);
      await touchOrder();
      return json(req, 200, { verified: false, reason: 'used', message: 'Esa transferencia ya se usó para pagar otro pedido.' });
    }

    // 3) Cuenta del restaurante.
    const { data: bank } = await db.from('restaurant_bank_accounts').select('clabe').eq('restaurant_id', order.restaurant_id).maybeSingle();
    const clabe = (bank?.clabe ?? '').replace(/\D/g, '');
    if (clabe.length !== 18) {
      await db.from('payments').update({ ...patch, cep_status: 'error' }).eq('id', pay.id);
      await touchOrder();
      return json(req, 200, { verified: false, reason: 'no_account', message: 'El restaurante revisará tu comprobante manualmente.' });
    }
    const receptor = await receiverFromClabe(clabe);
    if (!receptor) {
      await db.from('payments').update({ ...patch, cep_status: 'error' }).eq('id', pay.id);
      await touchOrder();
      return json(req, 200, { verified: false, reason: 'no_bank', message: 'El restaurante revisará tu comprobante manualmente.' });
    }

    // 4) Banxico: fecha del pedido y hoy (por si pagó pasada la medianoche).
    const monto = (order.total / 100).toFixed(2);
    const dates = [...new Set([cdmxDate(new Date(order.created_at)), cdmxDate(new Date())])];
    let result: CepResult = { found: false };
    for (const fecha of dates) {
      result = await consultaCep({ fecha, clave, emisor, receptor: receptor[0], cuenta: clabe, monto });
      if (result.found) break;
    }

    const now = new Date().toISOString();
    if (!result.found) {
      await db.from('payments').update({ ...patch, cep_status: 'not_found', cep_checked_at: now }).eq('id', pay.id);
      await touchOrder();
      return json(req, 200, {
        verified: false,
        reason: 'not_found',
        message: 'Banxico aún no muestra esa transferencia. Puede tardar unos minutos: revisa la clave de rastreo, el banco y que el monto sea exacto, e intenta de nuevo.',
      });
    }

    // 5) Doble revisión con el XML (si Banxico lo entregó).
    const d = result.data;
    const cuentaOk = !d.beneficiario_cuenta || d.beneficiario_cuenta.replace(/\D/g, '') === clabe;
    const montoOk = !d.monto || Math.round(Number(d.monto) * 100) === order.total;
    if (!cuentaOk || !montoOk) {
      await db.from('payments').update({ ...patch, cep_status: 'mismatch', cep_data: d, cep_checked_at: now }).eq('id', pay.id);
      await touchOrder();
      return json(req, 200, { verified: false, reason: 'mismatch', message: 'La transferencia existe pero la cuenta o el monto no coinciden con tu pedido.' });
    }

    const upd = await db
      .from('payments')
      .update({ ...patch, status: 'approved', tracking_key: clave, cep_status: 'verified', cep_data: d, cep_checked_at: now, reviewed_at: now })
      .eq('id', pay.id);
    if (upd.error) {
      if (upd.error.code === '23505') return json(req, 200, { verified: false, reason: 'used', message: 'Esa transferencia ya se usó para pagar otro pedido.' });
      throw upd.error;
    }
    await db.from('orders').update({ payment_status: 'approved', updated_at: now }).eq('id', order.id);
    await db.from('audit_log').insert({
      restaurant_id: order.restaurant_id,
      actor_id: null,
      action: 'payment.verified_cep',
      entity: 'payment',
      entity_id: pay.id,
      details: { order_number: order.order_number, tracking_key: clave, amount: order.total, cep: d },
    });
    return json(req, 200, { verified: true, order_number: order.order_number, cep: d });
  } catch (e) {
    console.error('verify-transfer', e);
    return fail(req, 502, 'BANXICO', 'No pudimos consultar a Banxico en este momento. Intenta de nuevo en un minuto.');
  }
});
