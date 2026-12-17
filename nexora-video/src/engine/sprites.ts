// Pre-rendered light sprites. Additively blended, so they behave like light.

const RGB: [number, number, number][] = [
  [230, 241, 255], // ice
  [86, 214, 255], // cyan
  [255, 178, 94], // amber
];

const make = (size: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  draw(c.getContext("2d")!);
  return c;
};

export type SpriteSet = { glow: HTMLCanvasElement[]; bokeh: HTMLCanvasElement[] };

let cache: SpriteSet | null = null;

export const getSprites = (): SpriteSet => {
  if (cache) return cache;
  const glow = RGB.map(([r, g, b]) =>
    make(64, (ctx) => {
      const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(255,255,255,1)`);
      gr.addColorStop(0.1, `rgba(${r},${g},${b},0.95)`);
      gr.addColorStop(0.28, `rgba(${r},${g},${b},0.32)`);
      gr.addColorStop(0.6, `rgba(${r},${g},${b},0.06)`);
      gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 64, 64);
    }),
  );
  // out-of-focus disc with a faint brighter rim, like a real lens
  const bokeh = RGB.map(([r, g, b]) =>
    make(96, (ctx) => {
      const gr = ctx.createRadialGradient(48, 48, 0, 48, 48, 46);
      gr.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
      gr.addColorStop(0.78, `rgba(${r},${g},${b},0.62)`);
      gr.addColorStop(0.92, `rgba(${r},${g},${b},0.85)`);
      gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(48, 48, 46, 0, Math.PI * 2);
      ctx.fill();
    }),
  );
  cache = { glow, bokeh };
  return cache;
};
