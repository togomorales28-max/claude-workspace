/**
 * POST /functions/v1/manage-users   (Authorization: Bearer <sesión del usuario>)
 *
 * Operaciones que requieren la API de administración de Auth (crear cuentas):
 *  - add_member:        dueño/admin del restaurante o CraftCode agrega a alguien al equipo.
 *  - create_restaurant: solo CraftCode. Crea restaurante, suscripción y cuenta del dueño.
 *  - set_password:      solo CraftCode. Restablece la contraseña de un usuario.
 * Quien llama se identifica con su token; los permisos se revisan aquí.
 */
import { z } from 'zod';
import { adminClient } from '../_shared/admin.ts';
import { fail, json, preflight } from '../_shared/http.ts';
import { isValidSlug } from '../_shared/domain/slug.ts';

const email = z.string().trim().toLowerCase().email('Correo inválido.');
const password = z.string().min(10, 'La contraseña debe tener al menos 10 caracteres.').max(72);
const name = z.string().trim().min(2, 'Escribe el nombre.').max(120);

const body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add_member'), restaurant_id: z.string().uuid(), email, full_name: name, password: password.optional(), role: z.enum(['owner', 'admin', 'staff']) }),
  z.object({
    action: z.literal('create_restaurant'),
    name: z.string().trim().min(2).max(80),
    slug: z.string().refine(isValidSlug, 'URL inválida o reservada.'),
    plan_id: z.string().min(2).max(32),
    owner: z.object({ email, full_name: name, password: password.optional() }),
  }),
  z.object({ action: z.literal('set_password'), user_id: z.string().uuid(), password }),
]);

type Db = ReturnType<typeof adminClient>;

async function findUserByEmail(db: Db, address: string) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === address);
    if (u || data.users.length < 1000) return u ?? null;
  }
  return null;
}

/** Devuelve el id del usuario (lo crea si no existe). */
async function ensureUser(db: Db, address: string, fullName: string, pw?: string): Promise<{ id: string; created: boolean }> {
  const existing = await findUserByEmail(db, address);
  if (existing) return { id: existing.id, created: false };
  if (!pw) throw new Response(JSON.stringify({ error: { code: 'PASSWORD_REQUIRED', message: 'Es una cuenta nueva: define una contraseña inicial.' } }), { status: 422 });
  const { data, error } = await db.auth.admin.createUser({ email: address, password: pw, email_confirm: true, user_metadata: { full_name: fullName } });
  if (error) throw error;
  await db.from('profiles').update({ full_name: fullName }).eq('id', data.user.id);
  return { id: data.user.id, created: true };
}

Deno.serve(async (req) => {
  const early = preflight(req);
  if (early) return early;

  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return fail(req, 401, 'UNAUTHENTICATED', 'Inicia sesión.');

  let input: z.infer<typeof body>;
  try {
    const parsed = body.safeParse(await req.json());
    if (!parsed.success) return fail(req, 400, 'VALIDATION', parsed.error.issues[0]?.message ?? 'Datos inválidos.');
    input = parsed.data;
  } catch {
    return fail(req, 400, 'INVALID_JSON', 'Solicitud inválida.');
  }

  try {
    const db = adminClient();
    const { data: who, error: authErr } = await db.auth.getUser(token);
    if (authErr || !who.user) return fail(req, 401, 'UNAUTHENTICATED', 'Tu sesión venció. Vuelve a entrar.');
    const caller = who.user.id;
    const { data: profile } = await db.from('profiles').select('platform_role').eq('id', caller).maybeSingle();
    const isSuper = profile?.platform_role === 'superadmin';

    if (input.action === 'add_member') {
      if (!isSuper) {
        const { data: m } = await db.from('restaurant_users').select('role').eq('restaurant_id', input.restaurant_id).eq('user_id', caller).maybeSingle();
        const allowed = m?.role === 'owner' || (m?.role === 'admin' && input.role === 'staff');
        if (!allowed) return fail(req, 403, 'FORBIDDEN', 'Solo el dueño puede agregar administradores; un administrador puede agregar empleados.');
      }
      const user = await ensureUser(db, input.email, input.full_name, input.password);
      const { error } = await db.from('restaurant_users').upsert({ restaurant_id: input.restaurant_id, user_id: user.id, role: input.role });
      if (error) {
        if (error.hint === 'PLAN_LIMIT') return fail(req, 409, 'PLAN_LIMIT', error.message);
        throw error;
      }
      return json(req, 200, { user_id: user.id, created: user.created });
    }

    if (!isSuper) return fail(req, 403, 'FORBIDDEN', 'Solo CraftCode puede hacer esto.');

    if (input.action === 'set_password') {
      const { error } = await db.auth.admin.updateUserById(input.user_id, { password: input.password });
      if (error) throw error;
      return json(req, 200, { ok: true });
    }

    // create_restaurant
    const { data: plan } = await db.from('plans').select('id').eq('id', input.plan_id).maybeSingle();
    if (!plan) return fail(req, 422, 'PLAN_NOT_FOUND', 'El plan no existe.');
    const { data: taken } = await db.from('restaurants').select('id').eq('slug', input.slug).maybeSingle();
    if (taken) return fail(req, 409, 'SLUG_TAKEN', 'Esa URL ya la usa otro restaurante.');

    const owner = await ensureUser(db, input.owner.email, input.owner.full_name, input.owner.password);
    const { data: r, error: rErr } = await db.from('restaurants').insert({ name: input.name, slug: input.slug }).select('id').single();
    if (rErr) throw rErr;
    const { error: sErr } = await db.from('subscriptions').insert({ restaurant_id: r.id, plan_id: input.plan_id, status: 'trialing', current_period_end: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) });
    if (sErr) throw sErr;
    const { error: mErr } = await db.from('restaurant_users').insert({ restaurant_id: r.id, user_id: owner.id, role: 'owner' });
    if (mErr) throw mErr;
    await db.from('audit_log').insert({ restaurant_id: r.id, actor_id: caller, action: 'restaurant.create', entity: 'restaurant', entity_id: r.id, details: { slug: input.slug, plan: input.plan_id, owner: input.owner.email } });
    return json(req, 201, { restaurant_id: r.id, owner_created: owner.created });
  } catch (err) {
    if (err instanceof Response) {
      const b = await err.json();
      return fail(req, err.status, b.error.code, b.error.message);
    }
    console.error('manage-users', err);
    const msg = (err as { message?: string })?.message ?? '';
    if (/already been registered|already exists/i.test(msg)) return fail(req, 409, 'EMAIL_TAKEN', 'Ese correo ya tiene cuenta.');
    if (/password/i.test(msg)) return fail(req, 422, 'WEAK_PASSWORD', 'La contraseña no cumple los requisitos.');
    return fail(req, 500, 'INTERNAL', 'No se pudo completar. Intenta de nuevo.');
  }
});
