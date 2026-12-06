# Florería Shanon — Tienda en línea + Panel (React · Tailwind · Supabase · Capacitor)

Florería Shanon, Nogales, Sonora (zona horaria `America/Hermosillo`). Copia independiente de Burger Steak
adaptada a florería: arreglos con tamaño, tipo de flor, color y extras; entrega programada por fecha y horario;
destinatario, mensaje de tarjeta y entrega sorpresa.

| Ruta | Qué hace |
|---|---|
| `/` | Tienda: catálogo con fotos, carrito y pedido 100 % en la página (sin WhatsApp para el cliente, no se instala) |
| `/pedido/:id` | Estatus en vivo: Recibido → En preparación → En camino / Listo para recoger → Entregado |
| `/admin` | Panel: tablero de pedidos (Hoy / Mañana / Todos), alarma, comprobantes, catálogo y ajustes |
| `/admin/instalar` | Instalar el panel como app (PWA). También existe el APK de Android |

## Arranque rápido (modo demo)

```bash
npm ci
npm run dev            # http://localhost:5173
```

Sin URL de Supabase en `.env*`, la app corre en **modo demo** (datos en el navegador, localStorage):
- Panel: `/admin` → **Usar cuenta demo** (`demo@floreriashanon.mx` / `shanon123`).
- Abre la tienda y el panel en dos pestañas: pedidos y estatus se sincronizan al instante.
- Los 8 arreglos de muestra dicen “(ejemplo)”: cámbialos en **Catálogo**.

## Reglas de la florería

- **Entregas:** fecha (hasta 30 días) y horario mañana 9–12, tarde 12–16 y noche 16–21, recortado al horario
  de la tienda. No se ofrece un día u hora cerrada ni con menos de **3 h** de anticipación
  (Ajustes → *Anticipación mínima*). La misma regla se valida en la tienda y en el servidor (`create-order`).
- **Envío** $80, **gratis desde $1,500**; también *Recoger en tienda*.
- **Pagos:** efectivo y transferencia. La transferencia solo aparece con una **CLABE real** (válida y que no
  sea la de demo). Se verifica con el **CEP de Banxico** (clave de rastreo + banco; CLABE y monto deben
  coincidir). El pedido entra al panel cuando el pago se confirma; si Banxico no lo encuentra, entra como
  **Revisar comprobante** para aprobarlo a mano. En demo, una clave de rastreo que empiece con `NO` simula
  “no encontrado”.
- **Modo prueba** (panel): pedidos de prueba a cualquier hora, aunque la tienda esté cerrada.
- **Imprimir tarjeta:** en el detalle del pedido, el mensaje de tarjeta sale en grande.

## Supabase (ya conectado)

✅ Proyecto `floreria-shanon` (`llyezvdrlaranttjjnvl`, us-west-1) creado el 06/12/2026: migraciones aplicadas,
florería + 8 arreglos de ejemplo cargados y funciones `create-order` y `verify-transfer` desplegadas.
`.env.production` y `.env.panel` ya apuntan a él (la llave anon es pública; la seguridad la dan las políticas RLS).
Pendiente: el correo del dueño (`restaurants.email`) y la *Site URL* en Authentication → URL Configuration.

### Para montarlo en otro proyecto

1. Crea un proyecto en <https://supabase.com/dashboard> (región `us-west-1` o la más cercana).
2. Aplica las migraciones **en orden** (`supabase link --project-ref <ref> && supabase db push`, o pega cada
   archivo de `supabase/migrations/` en el *SQL Editor* en orden de nombre).
3. Abre `supabase/seed.sql`, cambia `CAMBIA-ESTE-CORREO@ejemplo.com` por **tu correo** y ejecútalo en el
   SQL Editor. Crea la florería, el horario (L–S 9–19, D 10–14) y los 8 arreglos de ejemplo.
4. Despliega las funciones:
   ```bash
   supabase functions deploy create-order --no-verify-jwt
   supabase functions deploy verify-transfer
   ```
5. En *Authentication → URL Configuration* pon la URL de tu sitio (y `https://<tu-sitio>/admin`) como Site URL / Redirect URL.
6. Copia *Project URL* y la llave *anon / publishable* (Settings → API) a `.env.production` **y** `.env.panel`:
   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<llave pública>
   ```
7. Entra a `/admin` → **Crear cuenta** con el mismo correo del paso 3: la cuenta queda como dueña de la florería.
8. **Ajustes → Pagos:** escribe tu CLABE (18 dígitos; se valida el dígito verificador) para activar transferencia.

Luego vuelve a compilar la web (`npm run build`) y el APK (Actions → *APK del Panel Florería Shanon* → *Run workflow*).

## Publicar la tienda

```bash
npm run build                                  # Netlify / Cloudflare Pages → carpeta dist/
BASE_PATH=/ npm run build                      # GitHub Pages en <organizacion>.github.io
cp dist/index.html dist/404.html && touch dist/.nojekyll
```

- **Netlify:** arrastra el zip/carpeta en *Sites → Add new site → Deploy manually* (incluye `_redirects` y `_headers`).
- **Cloudflare Pages:** *Workers & Pages → Create → Pages → Upload assets* (la SPA funciona sin `_redirects`).
- **GitHub Pages:** sube el contenido a la raíz de un repositorio llamado `<organizacion>.github.io`
  (Settings → Pages → *Deploy from a branch*, `main` / root). `404.html` hace que funcionen `/admin` y `/pedido/...`.

## APK del panel

`.github/workflows/floreria-shanon-apk.yml` compila `PanelFloreriaShanon.apk` (Capacitor + Gradle, firma de
depuración: se instala directo, sin Play Store) y lo publica en Releases → *Panel Florería Shanon (APK)*.
Usa `.env.panel`; sin URL de Supabase el APK queda en modo demo.

## Archivos clave

- `src/lib/delivery.js` — fechas, horarios y anticipación (copiado a `supabase/functions/create-order/delivery.ts`;
  si lo cambias, vuelve a copiarlo).
- `src/lib/api/seed.js` — datos demo; `scripts/seed-sql.mjs` genera `supabase/seed.sql` a partir de ellos.
- `supabase/migrations/20261206000100_floreria.sql` — columnas de florería (destinatario, tarjeta, fecha, horario, sorpresa).
