import { env } from './env';

/** Mensajes en español para los códigos de error de negocio (HINT de Postgres o code de Edge Functions). */
const MESSAGES: Record<string, string> = {
  PAYMENT_REQUIRED: 'Confirma el pago antes de preparar el pedido.',
  INVALID_TRANSITION: 'Ese cambio de estado no está permitido.',
  ORDER_CLOSED: 'Este pedido ya está cerrado.',
  NOT_FOUND: 'No se encontró el registro.',
  REASON_REQUIRED: 'Escribe el motivo.',
  TRACKING_KEY_USED: 'Esa clave de rastreo ya se usó en otro pedido.',
  PLAN_LIMIT: 'Alcanzaste el límite de tu plan.',
  LAST_OWNER: 'El restaurante debe tener al menos un dueño.',
  '42501': 'No tienes permiso para hacer esto.',
  '23505': 'Ya existe un registro con ese dato.',
  '23514': 'Algún dato no es válido.',
  PGRST116: 'No se encontró el registro.',
};

interface ErrorLike {
  message?: string;
  hint?: string | null;
  code?: string;
  error?: { code?: string; message?: string };
}

/** Convierte cualquier error (Supabase, Edge Function, red) en un mensaje claro. */
export function errorMessage(err: unknown, fallback = 'Algo salió mal. Intenta de nuevo.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const e = err as ErrorLike;
  if (e.error?.message) return e.error.message;
  if (e.hint && MESSAGES[e.hint]) return MESSAGES[e.hint]!;
  if (e.code && MESSAGES[e.code]) {
    // Los errores de negocio traen su propio mensaje en español.
    return e.code === 'P0001' && e.message ? e.message : MESSAGES[e.code]!;
  }
  if (e.code === 'P0001' && e.message) return e.message;
  if (e.message && /Failed to fetch|NetworkError|Load failed/i.test(e.message)) {
    return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
  }
  if (e.message && /Invalid login credentials/i.test(e.message)) return 'Correo o contraseña incorrectos.';
  if (e.message && /Email not confirmed/i.test(e.message)) return 'Tu correo aún no está confirmado.';
  return fallback;
}

export const functionUrl = (name: string) => `${env.functionsUrl || `${env.supabaseUrl}/functions/v1`}/${name}`;

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public details?: unknown) {
    super(message);
  }
}

/** Llama una Edge Function pública. Lanza ApiError con mensaje para el usuario. */
export async function callFunction<T>(name: string, init: { body: BodyInit; json?: boolean; token?: string }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(functionUrl(name), {
      method: 'POST',
      headers: {
        apikey: env.supabaseAnonKey,
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
        ...(init.json !== false ? { 'Content-Type': 'application/json' } : {}),
      },
      body: init.body,
    });
  } catch {
    throw new ApiError('NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo.', 0);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: { code: string; message: string } }) | null;
  if (!res.ok || !data || data.error) {
    throw new ApiError(data?.error?.code ?? 'HTTP_' + res.status, data?.error?.message ?? 'Algo salió mal. Intenta de nuevo.', res.status, data?.error);
  }
  return data;
}
