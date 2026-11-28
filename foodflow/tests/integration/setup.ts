import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

interface LocalEnv {
  API_URL: string;
  ANON_KEY: string;
  SERVICE_ROLE_KEY: string;
}

function readEnv(): LocalEnv {
  const out = execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(out.slice(out.indexOf('{'))) as LocalEnv;
}

export const env = readEnv();
const FUNCTIONS_URL = `${env.API_URL}/functions/v1`;

/**
 * URL de cada Edge Function. Por defecto, `supabase functions serve`.
 * Si el runtime de Docker no puede descargar dependencias (p. ej. detrás de un
 * proxy TLS), las funciones se pueden servir con Deno y declararse así:
 *   FF_FUNCTION_URLS="create-order=http://127.0.0.1:8101,payment-proof=http://127.0.0.1:8102"
 */
const overrides = Object.fromEntries(
  (process.env.FF_FUNCTION_URLS ?? '').split(',').filter(Boolean).map((kv) => kv.split('=') as [string, string]),
);
export const fnUrl = (name: string) => overrides[name] ?? `${FUNCTIONS_URL}/${name}`;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(env.API_URL, env.SERVICE_ROLE_KEY, opts);
export const anon = () => createClient(env.API_URL, env.ANON_KEY, opts);

/** Crea un usuario de prueba y devuelve un cliente con su sesión. */
export async function userClient(label: string): Promise<{ id: string; db: SupabaseClient }> {
  const email = `${label}-${randomUUID().slice(0, 8)}@test.foodflow.local`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const db = createClient(env.API_URL, env.ANON_KEY, opts);
  const { error: e2 } = await db.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  return { id: data.user.id, db };
}

export async function callFunction(name: string, body: unknown, init: RequestInit = {}) {
  const res = await fetch(fnUrl(name), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: env.ANON_KEY },
    body: JSON.stringify(body),
    ...init,
  });
  return { status: res.status, body: (await res.json()) as Record<string, any> };
}

export const demoId = async () => {
  const { data } = await admin.from('restaurants').select('id').eq('slug', 'burguer-steak').single();
  return data!.id as string;
};

/** Deja el restaurante abierto 24 h para que las pruebas no dependan de la hora. */
export async function openAllDay(restaurantId: string) {
  await admin.from('restaurant_hours').delete().eq('restaurant_id', restaurantId);
  await admin.from('restaurant_hours').insert(
    [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ restaurant_id: restaurantId, weekday, opens_at: '00:00', closes_at: '00:00' })),
  );
  await admin.from('restaurants').update({ accepting_orders: true }).eq('id', restaurantId);
}

export async function product(restaurantId: string, name: string) {
  const { data } = await admin
    .from('products')
    .select('id, base_price, product_options ( id, name, product_option_values ( id, name, price_delta, is_default ) )')
    .eq('restaurant_id', restaurantId)
    .eq('name', name)
    .single();
  return data as unknown as {
    id: string;
    base_price: number;
    product_options: Array<{ id: string; name: string; product_option_values: Array<{ id: string; name: string; price_delta: number; is_default: boolean }> }>;
  };
}

export const valueId = (p: Awaited<ReturnType<typeof product>>, group: string, value: string) =>
  p.product_options.find((g) => g.name === group)!.product_option_values.find((v) => v.name === value)!.id;

export const defaults = (p: Awaited<ReturnType<typeof product>>) =>
  p.product_options.flatMap((g) => g.product_option_values.filter((v) => v.is_default).map((v) => v.id));

export const randomPhone = () => `55${Math.floor(10000000 + Math.random() * 89999999)}`;
