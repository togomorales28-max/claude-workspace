import gsap from 'gsap';
import {useMemo} from 'react';
import {useT} from './tiempo';

/**
 * GSAP determinista para Remotion: la línea de tiempo anima un objeto plano,
 * queda en pausa y se posiciona en el segundo exacto del fotograma.
 */
export function useEstado<S extends Record<string, number>>(inicial: S, construir: (tl: gsap.core.Timeline, s: S) => void): S {
  const t = useT();
  const {s, tl} = useMemo(() => {
    const s = {...inicial};
    const tl = gsap.timeline({paused: true, defaults: {ease: 'power3.out', duration: 0.4}});
    construir(tl, s);
    tl.seek(0).seek(0.0001);
    return {s, tl};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  tl.seek(Math.max(0.0001, t));
  return {...s};
}

/** Interpolación puntual con curvas de GSAP. */
export const ease = (t: number, ini: number, dur: number, nombre = 'power3.out') =>
  gsap.parseEase(nombre)(Math.min(1, Math.max(0, (t - ini) / dur)));
export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
