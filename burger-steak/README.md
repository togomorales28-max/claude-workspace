# Burger Steak 2.0 — Tienda en línea + Panel (React · Tailwind · Supabase · Capacitor)

Proyecto fuente reconstruido a partir del build publicado (`burger-steak-netlify.zip` / `PanelBurgerSteak.apk`),
conectado al mismo backend Supabase (`foodflow`).

| Ruta | App | Qué hace |
|---|---|---|
| `/` | `StorefrontApp` | Menú de Burger Steak, personalización, carrito y checkout que abre WhatsApp |
| `/r/:slug` | `StorefrontApp` | Tienda de cualquier otro restaurante registrado |
| `/admin` | `LoginPage` → `AdminApp` | Iniciar sesión / **Crear cuenta**; tablero de pedidos, menú y ajustes |
| `/platform` | `PlatformApp` | Gestión multi-restaurante (solo superadmin) |

## Arranque rápido

```bash
npm install
npm run dev            # http://localhost:5173
```

Sin `.env` la app corre en **modo local** (localStorage) con el menú de Burger Steak precargado:
- Tienda: `http://localhost:5173/`
- Panel: `http://localhost:5173/admin` → cuenta demo `demo@burgersteak.mx` / `burger123`, o "Crear cuenta".
- Abre tienda y panel en dos pestañas: los pedidos, "Agotado" y "Tienda cerrada" se sincronizan al instante.

`npm run build` usa `.env.production` (ya trae la URL y la llave pública de `foodflow`), así que el build
de producción se conecta a Supabase. `npm run dev` también, por `.env.local`; bórralo para volver a modo local.

## Backend Supabase

✅ Ya aplicado en `foodflow` el 02/12/2026 (migraciones + edge function `create-order` v2). Para otro proyecto:

1. Aplica las migraciones **en orden**:
   - `supabase/migrations/20261202000100_payment_methods_enum.sql` (agrega `cash` y `card`)
   - `supabase/migrations/20261202000200_whatsapp_checkout.sql`
   (`supabase db push`, o pégalas en el SQL Editor una por una.)
2. Despliega la edge function: `supabase functions deploy create-order --no-verify-jwt`
3. (Opcional) En Auth → Providers → Email decide si exiges confirmar correo. Si sí, el restaurante se crea
   automáticamente en el primer inicio de sesión (los datos viajan en `user_metadata`).

Los cambios son aditivos: la versión anterior de la app sigue funcionando mientras migras.

## Instalar como app (sin Play Store)

- **Clientes:** `https://<tu-sitio>/instalar` → botón *Instalar ahora* (Android/PC) o 3 pasos en iPhone (Compartir → Agregar a inicio).
- **Restaurante:** `https://<tu-sitio>/admin/instalar` → instala el *Panel Burger Steak* como app aparte (ícono y nombre propios).
- El panel instalado ofrece: alarma que se repite hasta aceptar, notificaciones del sistema, pantalla siempre encendida y aviso al cliente por WhatsApp (botón **Alertas**).
- Hay aviso de “versión nueva” y de “sin conexión”.

## Publicar gratis sin el botón “Powered by Netlify”: Cloudflare Pages

1. Crea una cuenta gratis en https://dash.cloudflare.com (solo correo y contraseña).
2. Menú **Workers y Pages** → **Crear** → pestaña **Pages** → **Subir recursos (Upload assets)**.
3. Nombre del proyecto: `burgersteak` → quedará en `https://burgersteak.pages.dev`.
4. Arrastra `entregables/burger-steak-cloudflare.zip` y toca **Implementar**.
5. En Supabase → Authentication → URL Configuration agrega `https://burgersteak.pages.dev/**` a *Redirect URLs*
   (para los enlaces de recuperar contraseña y cambio de correo).

Sin anuncios ni marca, ancho de banda ilimitado, HTTPS y dominio propio gratis. El zip de Cloudflare no lleva
`_redirects`: Cloudflare sirve la app en todas las rutas automáticamente.

## Pago por transferencia verificado con Banxico

1. **Ajustes → Pagos**: activa *Transferencia* y escribe la **CLABE real** (se valida el dígito verificador y se muestra el banco).
2. El cliente elige transferencia → *Continuar al pago* → ve la CLABE y el **monto exacto**, sube su **comprobante** (foto o PDF), escribe la **clave de rastreo** y elige su banco.
3. La edge function `verify-transfer` consulta el **CEP de Banxico (SPEI)** con fecha + clave de rastreo + banco emisor + banco receptor (de la CLABE) + CLABE + monto exacto. Si Banxico confirma la operación, el pago se aprueba solo y el pedido **entra a la sucursal** (suena el panel).
4. Si Banxico aún no la muestra (puede tardar minutos) el cliente reintenta; el comprobante queda guardado (bucket privado `payment-proofs`) y el panel lo marca como **📎 Revisar comprobante** para aprobar o rechazar a mano.
5. Una clave de rastreo no puede pagar dos pedidos. Mientras no haya pago ni comprobante, el pedido aparece como **Esperando pago** y no suena.

Notas: funciona con transferencias SPEI a CLABE (no con depósitos en efectivo ni pagos con tarjeta). En modo demo, una clave que empiece con `NO` simula "no encontrada" y cualquier otra se aprueba.

## Modo de prueba

En el panel, **Pedidos → Probar → Crear pedido de prueba** crea un pedido real (etiqueta 🧪 Prueba) por el mismo
camino que un cliente: suena la alerta y se puede pasar por Pendiente → En preparación → Listo → Entregado.
No cuenta en las ventas y se borra con **Borrar pedidos de prueba**.

## APK Android

GitHub Actions (`.github/workflows/burger-steak-apk.yml`) compila el APK con Gradle en cada push a `burger-steak/**`
y lo publica en **Releases → Panel Burger Steak (APK)** y como artifact. Va firmado con la llave de depuración de
Android, así que se instala directo (permite “Instalar apps desconocidas”).

## Builds

```bash
npm run build          # web → dist/   (Netlify: publica dist/, ya incluye _redirects y _headers)
npm run build:panel    # APK → dist-panel/ (abre directo en /admin)
npm run cap:android    # sync + abre Android Studio (la primera vez: npx cap add android)
```

## Estructura

```
src/
  App.jsx                    rutas + AuthProvider
  lib/
    api/index.js             elige adaptador: supabase.js o local.js (misma interfaz)
    api/seed.js              menú de ejemplo (Cowboy, Gula, House Sampler, Papas Flamin Hot, Malteada…)
    pricing.js               cálculo del pedido (idéntico al de la edge function)
    whatsapp.js              mensaje del pedido, mensajes de estatus, wa.me, Maps
    payments.js / dates.js / money.js
  storefront/                StorefrontApp, ProductSheet, CheckoutSheet, OrderSuccess, useCart
  auth/LoginPage.jsx         iniciar sesión / crear cuenta / recuperar contraseña
  admin/                     AdminApp (shell), OrdersBoard (Kanban), MenuManager (CRUD), SettingsPage
  platform/PlatformApp.jsx
supabase/
  migrations/                columnas nuevas, RPC register_restaurant, get_public_payment_info, estados
  functions/create-order/    validación y alta de pedidos (efectivo/tarjeta/transferencia)
```
