# Jesse Digital

Sitio oficial del estudio. React 19, Vite, TypeScript, Tailwind CSS 4, GSAP + ScrollTrigger, Lenis y Three.js.

## Empezar

```bash
npm install
npm run dev       # desarrollo en http://localhost:5173
npm run build     # revisa tipos y genera dist/
npm run preview   # sirve dist/ para revisarlo
npm run build:html  # un solo archivo: dist-html/jesse-digital.html
```

Requiere Node 22 o superior.

## Antes de publicar

1. **WhatsApp.** Abre `src/config/site.ts` y escribe el número en `whatsapp`, solo dígitos, con lada de país (`52` + 10 dígitos). Mientras esté vacío, el formulario funciona pero WhatsApp pide elegir el contacto y se muestra un aviso.
2. **Dominio.** Si ya tienes dominio propio, ponlo en `url` (mismo archivo). Vacío, se usa el que asigne Netlify. De ahí salen la URL canónica y la imagen al compartir.

## Publicar en Netlify

1. *Add new site → Import an existing project* y elige el repositorio.
2. En **Base directory** escribe `jesse-digital`. El resto lo lee de `netlify.toml`.
3. Publica. `public/_redirects` hace que `/proyectos/turnex` y similares abran directo.

Para subirlo a mano: `npm run build` y arrastra `dist/` a Netlify. En ese caso define `url` antes de compilar.

## Dónde está cada cosa

| Quiero cambiar | Archivo |
| --- | --- |
| WhatsApp, dominio, ciudad | `src/config/site.ts` |
| Textos y estado de los proyectos ("Concepto", "Demo") | `src/config/projects.ts` |
| Textos de servicios | `src/sections/Services.tsx` |
| Historia y oficios de la cinta | `src/sections/About.tsx` |
| Mensaje que se envía por WhatsApp | `src/lib/whatsapp.ts` |
| Colores, tipografía y escala | `src/index.css` (`@theme`) |
| Título, descripción y datos para Google | `index.html` |
| Forma del monograma (SVG) | `src/lib/monogram.ts` |
| Cromo, luces y sombra del 3D | `src/lib/chromeScene.ts` |

`src/demos/` contiene las maquetas vivas: cada una es un componente que se usa en la galería y en la vista ampliada.

## Cómo se comporta

- **Escritorio** (1024 px o más): servicios con escenario fijo que se transforma y galería horizontal ligada al scroll vertical. Todo con `position: sticky`, sin secuestrar el scroll.
- **Celular y tableta**: composición vertical propia y scroll nativo.
- **3D**: se carga después del contenido. En equipos modestos, con ahorro de datos o sin WebGL queda el render fijo (`monograma-*.webp`). También se apaga solo si el equipo no sostiene el ritmo.
- **`prefers-reduced-motion`**: sin Lenis, sin animaciones y con todo el contenido visible.

## Imágenes

Todas son renders propios hechos con Blender; las escenas están en `renders/`:

```bash
pip install bpy pillow                       # bpy pide una versión exacta de Python
python renders/scenes.py rojo .9 salida      # nogales, va, vb, rojo, victoria, mop, pole, cut-spray…
```

Las versiones para web van en `src/assets/<nombre>-<ancho>.webp` y el `srcset` se arma solo.

## Por confirmar

- Los cuatro proyectos aparecen como *Concepto* o *Demo*. Cuando alguno esté publicado y autorizado, cambia su `status`.
- "Vivero Nopal", los barberos de Turnex y los datos de la gráfica de campañas son ficticios y están señalados como demostración.

## Licencias

Tipografías bajo SIL Open Font License 1.1: Host Grotesk, Gloock, Anton, Space Grotesk, Bagel Fat One y Young Serif. GSAP se usa bajo su licencia estándar gratuita.
