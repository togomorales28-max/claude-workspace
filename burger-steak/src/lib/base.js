// Ruta base donde está publicada la app: "/" (Netlify, Cloudflare, APK) o "/claude-workspace/" (GitHub Pages).
export const BASE = import.meta.env.BASE_URL || '/';

/** "/icons/x.png" → "<BASE>icons/x.png". Deja igual URLs completas (https://, data:, blob:). */
export function asset(path) {
  if (!path || typeof path !== 'string') return path;
  return /^\/(?!\/)/.test(path) ? BASE + path.slice(1) : path;
}

/** Inverso de asset(): se guarda en la base de datos sin la ruta base. */
export function unasset(path) {
  if (!path || typeof path !== 'string' || BASE === '/') return path;
  return path.startsWith(BASE) ? '/' + path.slice(BASE.length) : path;
}

/** Nombre base para el router ("" o "/claude-workspace"). */
export const ROUTER_BASENAME = BASE.replace(/\/$/, '');
