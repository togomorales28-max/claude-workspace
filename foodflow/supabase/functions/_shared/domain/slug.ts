export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;

/** Rutas que no pueden usarse como identificador de restaurante. */
export const RESERVED_SLUGS = new Set(['admin', 'platform', 'api', 'app', 'login', 'www', 'foodflow', 'craftcode', 'r']);

/** "Taquería El Güero #2" → "taqueria-el-guero-2" */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && !RESERVED_SLUGS.has(slug);
}
