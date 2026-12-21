import gsap from 'gsap';
import {useMemo} from 'react';

// Curvas de GSAP usadas como funciones puras (deterministas: Remotion renderiza cada frame por separado)
export const E = {
  out: gsap.parseEase('power3.out'), in: gsap.parseEase('power2.in'), inOut: gsap.parseEase('power2.inOut'),
  back: gsap.parseEase('back.out(2.2)'), elastic: gsap.parseEase('elastic.out(1, 0.45)'),
  expo: gsap.parseEase('expo.out'), bounce: gsap.parseEase('bounce.out'),
};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const prog = (t: number, start: number, dur: number) => clamp((t - start) / dur);
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/**
 * Línea de tiempo GSAP pausada sobre un objeto proxy: en cada frame se hace seek(t)
 * y se leen los valores. Permite coreografías GSAP con render 100 % determinista.
 */
export function useGsapTimeline<T extends Record<string, number>>(init: T, build: (tl: gsap.core.Timeline, o: T) => void, t: number): T {
  const {tl, o} = useMemo(() => {
    const o = {...init};
    const tl = gsap.timeline({paused: true});
    build(tl, o);
    return {tl, o};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  tl.seek(Math.max(0, t), true);
  return {...o};
}
