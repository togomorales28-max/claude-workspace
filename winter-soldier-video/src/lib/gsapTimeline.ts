import { useMemo } from "react";
import gsap from "gsap";

/**
 * GSAP dirigido por fotograma: la línea de tiempo se construye en pausa y se
 * posiciona con seek(t) en cada render, así el resultado es determinista y
 * compatible con el render paralelo de Remotion.
 */
export function useGsap<T extends Record<string, number>>(
  initial: T,
  build: (tl: gsap.core.Timeline, s: T) => void,
  t: number,
): T {
  const { tl, state } = useMemo(() => {
    const state = { ...initial };
    const tl = gsap.timeline({ paused: true });
    build(tl, state);
    return { tl, state };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  tl.seek(Math.max(0, t), true);
  return { ...state };
}
