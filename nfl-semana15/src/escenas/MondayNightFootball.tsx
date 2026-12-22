/**
 * MÓDULO PENDIENTE: Patriots en Chiefs, lunes por la noche.
 *
 * No tiene marcador, guion ni duración a propósito: mientras no exista la entrada "ne_kc" en
 * guion/guion.py y en src/data/tiempos.json, Root no registra la composición y el render la omite.
 *
 * Para completarlo (12 a 18 s), cuando el partido sea FINAL en ESPN (id 401873139) y en NFL.com:
 *   1. agregar `ne_kc` a PARTIDOS en src/data/episodio.ts, con el marcador oficial
 *   2. escribir las líneas de `ne_kc` en guion/guion.py y sus efectos en scripts/mezcla.py
 *   3. escribir la escena aquí (misma estructura que DenLv.tsx) y poner LISTO = true
 *   4. voz.py --solo ne_kc, tiempos.py --solo ne_kc, mezcla.py --solo ne_kc, node scripts/render.mjs
 */
export const LISTO: boolean = false;
export const MondayNightFootball: React.FC = () => null;
