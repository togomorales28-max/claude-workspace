/**
 * POST /functions/v1/payment-proof   (multipart/form-data: token, file)
 *
 * El cliente sube el comprobante de su transferencia. Se valida el token del
 * pedido, el tipo real del archivo (firma de bytes, no la extensión) y el tamaño.
 * El archivo queda en el bucket privado `payment-proofs`; el pago sigue
 * "pendiente" hasta que el restaurante lo confirme.
 */
import { adminClient } from '../_shared/admin.ts';
import { fail, json, preflight } from '../_shared/http.ts';
import { PROOF_MAX_BYTES } from '../_shared/domain/payments.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Detecta el tipo por los primeros bytes. */
function sniff(bytes: Uint8Array): { mime: string; ext: string } | null {
  const b = (i: number) => bytes[i] ?? -1;
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return { mime: 'image/png', ext: 'png' };
  if (b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 && b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return { mime: 'application/pdf', ext: 'pdf' };
  return null;
}

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;

  const length = Number(req.headers.get('content-length') ?? 0);
  if (length > PROOF_MAX_BYTES + 64 * 1024) return fail(req, 413, 'TOO_LARGE', 'El archivo pesa más de 5 MB.');

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(req, 400, 'INVALID_FORM', 'Solicitud inválida.');
  }
  const token = String(form.get('token') ?? '');
  const file = form.get('file');
  if (!UUID.test(token)) return fail(req, 400, 'INVALID_TOKEN', 'Pedido no encontrado.');
  if (!(file instanceof File) || file.size === 0) return fail(req, 400, 'NO_FILE', 'Adjunta tu comprobante.');
  if (file.size > PROOF_MAX_BYTES) return fail(req, 413, 'TOO_LARGE', 'El archivo pesa más de 5 MB.');

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return fail(req, 415, 'UNSUPPORTED', 'Sube una foto (JPG, PNG, WEBP) o un PDF.');

  try {
    const db = adminClient();
    const { data: order } = await db
      .from('orders')
      .select('id, restaurant_id, status, payments ( id, status, proof_uploads )')
      .eq('public_token', token)
      .maybeSingle();
    type Pay = { id: string; status: string; proof_uploads: number };
    const rel = order?.payments as unknown as Pay | Pay[] | null | undefined;
    const payment = (Array.isArray(rel) ? rel[0] : rel) ?? null;
    if (!order || !payment) return fail(req, 404, 'NOT_FOUND', 'Pedido no encontrado.');
    if (order.status === 'cancelled') return fail(req, 409, 'ORDER_CLOSED', 'Este pedido fue cancelado.');
    if (!['pending', 'rejected'].includes(payment.status)) {
      return fail(req, 409, 'ALREADY_REVIEWED', 'El pago de este pedido ya fue confirmado.');
    }
    if (payment.proof_uploads >= 5) {
      return fail(req, 429, 'TOO_MANY_UPLOADS', 'Ya enviaste varios comprobantes. Comunícate con el restaurante.');
    }

    const path = `${order.restaurant_id}/${order.id}/${crypto.randomUUID()}.${type.ext}`;
    const { error: upErr } = await db.storage.from('payment-proofs').upload(path, bytes, { contentType: type.mime, upsert: false });
    if (upErr) throw upErr;

    const { error: updErr } = await db
      .from('payments')
      .update({ proof_path: path, proof_uploaded_at: new Date().toISOString(), proof_uploads: payment.proof_uploads + 1, status: 'pending', rejection_reason: null })
      .eq('id', payment.id);
    if (updErr) throw updErr;
    if (payment.status === 'rejected') {
      await db.from('orders').update({ payment_status: 'pending' }).eq('id', order.id);
    }

    return json(req, 200, { ok: true });
  } catch (err) {
    console.error('payment-proof', err);
    return fail(req, 500, 'INTERNAL', 'No pudimos guardar tu comprobante. Intenta de nuevo.');
  }
});
