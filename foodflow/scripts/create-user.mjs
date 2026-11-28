#!/usr/bin/env node
/**
 * Crea (o actualiza) un usuario del panel. Usa la service role: ejecútalo solo
 * en tu computadora o en CI, nunca desde el navegador.
 *
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run user:create -- \
 *     --email ana@restaurante.com --password '…' --name "Ana López" \
 *     (--superadmin | --restaurant burguer-steak --role owner|admin|staff)
 */
import { createClient } from '@supabase/supabase-js';
import { parseArgs } from 'node:util';

const { values: a } = parseArgs({
  options: {
    email: { type: 'string' }, password: { type: 'string' }, name: { type: 'string', default: '' },
    superadmin: { type: 'boolean', default: false }, restaurant: { type: 'string' }, role: { type: 'string', default: 'owner' },
  },
});

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };

if (!url || !key) die('Define SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.');
if (!a.email) die('Falta --email.');
if (!a.superadmin && !a.restaurant) die('Indica --superadmin o --restaurant <slug>.');
if (!['owner', 'admin', 'staff'].includes(a.role)) die('--role debe ser owner, admin o staff.');
if (a.password && a.password.length < 10) die('La contraseña debe tener al menos 10 caracteres.');

const db = createClient(url, key, { auth: { persistSession: false } });

async function findUser(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u || data.users.length < 1000) return u ?? null;
  }
}

let user = await findUser(a.email);
if (!user) {
  if (!a.password) die('Usuario nuevo: falta --password.');
  const { data, error } = await db.auth.admin.createUser({
    email: a.email, password: a.password, email_confirm: true, user_metadata: { full_name: a.name },
  });
  if (error) die(error.message);
  user = data.user;
  console.log(`✓ Usuario creado: ${a.email}`);
} else {
  if (a.password) await db.auth.admin.updateUserById(user.id, { password: a.password });
  console.log(`• Usuario existente: ${a.email}`);
}
if (a.name) await db.from('profiles').update({ full_name: a.name }).eq('id', user.id);

if (a.superadmin) {
  const { error } = await db.from('profiles').update({ platform_role: 'superadmin' }).eq('id', user.id);
  if (error) die(error.message);
  console.log('✓ Rol: superadministrador (CraftCode)');
} else {
  const { data: r } = await db.from('restaurants').select('id, name').eq('slug', a.restaurant).maybeSingle();
  if (!r) die(`No existe el restaurante "${a.restaurant}".`);
  const { error } = await db.from('restaurant_users').upsert({ restaurant_id: r.id, user_id: user.id, role: a.role });
  if (error) die(error.message);
  console.log(`✓ Rol: ${a.role} en ${r.name}`);
}
