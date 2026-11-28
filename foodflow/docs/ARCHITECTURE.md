# FoodFlow — Arquitectura técnica

Plataforma SaaS multi-restaurante de CraftCode: menú digital, pedidos, pagos con Mercado Pago y panel de pedidos en tiempo real.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Frontend | React 18 + Vite 6 + TypeScript estricto + Tailwind 4 | Requisito del proyecto; mismas versiones que FORGE en este repositorio. |
| Backend | Supabase: Postgres, Auth, Realtime, Storage y Edge Functions (Deno) | Un solo proveedor; RLS aísla a cada restaurante en la base de datos. |
| Hosting | Vercel (estático). Netlify también sirve. | El hosting no guarda secretos: toda la lógica privada vive en Edge Functions. |
| Moneda / país | MXN, `es-MX`, `America/Mexico_City` por defecto | Configurable por restaurante (`currency`, `timezone`). |
| Pagos | Mercado Pago Checkout Pro con **modelo Marketplace (OAuth)** | El dinero va directo a la cuenta de cada restaurante; CraftCode puede cobrar `marketplace_fee`. |
| Dinero | Enteros en **centavos** en todo el sistema | Sin errores de redondeo con decimales. |

## Estructura

```
foodflow/
├─ src/
│  ├─ app/                 router, Home, páginas de error
│  ├─ apps/
│  │  ├─ storefront/       /r/:slug   tienda del cliente (identidad del restaurante)
│  │  ├─ admin/            /admin     panel del restaurante (identidad FoodFlow)
│  │  └─ platform/         /platform  superadmin CraftCode
│  ├─ components/ui/       sistema de diseño (Button, Field, Badge, …)
│  ├─ lib/                 env, cliente Supabase, utilidades
│  └─ styles/              tokens de diseño y los dos temas
├─ supabase/
│  ├─ functions/
│  │  ├─ _shared/domain/   lógica de negocio pura, compartida navegador ↔ servidor
│  │  ├─ create-order/     (Fase 3/4)
│  │  ├─ mp-oauth/         (Fase 6)
│  │  └─ mp-webhook/       (Fase 6)
│  ├─ migrations/          (Fase 4)
│  └─ seed.sql             (Fase 4) restaurante de demostración
├─ tests/                  Vitest (dominio) y Playwright (flujos)
└─ docs/
```

Cada área se carga por separado (`lazy` del router): la tienda no descarga el panel.

### Lógica de dominio compartida

`supabase/functions/_shared/domain/` se importa desde el navegador con el alias `@shared` y desde Deno con rutas relativas. No depende de React, DOM, Node ni Deno; los imports llevan extensión `.ts`; `zod` se resuelve con npm en Vite y con `deno.json` en las funciones. Se verifica con `vitest` y con `deno check`.

| Módulo | Responsabilidad |
| --- | --- |
| `pricing.ts` | Valida productos, opciones (mín./máx., agotadas, repetidas), cantidades, entrega, pedido mínimo y cupones; calcula subtotal, envío, descuento y total. |
| `hours.ts` | Abierto/cerrado en la zona horaria del restaurante, turnos que cruzan la medianoche, próxima apertura. |
| `orderStatus.ts` | Máquina de estados del pedido y textos para el cliente. |
| `payments.ts` | Mapeo de estados de Mercado Pago y protección contra webhooks desordenados. |
| `schemas.ts` | Contrato de la petición de checkout (sin precios). |
| `money.ts`, `slug.ts` | Formato de moneda y URLs de restaurante. |

## Flujo de pedido

```
Navegador                         Edge Function create-order                 Postgres
─────────                         ──────────────────────────                 ────────
carrito (ids + cantidades
 + opciones + idempotency_key) ─► valida esquema (zod)
                                  lee menú, cupón, horario y ajustes ──────► (service role)
                                  computeOrder()  ← precios del servidor
                                  inserta pedido + copia de nombres/precios ► transacción
                                  ¿Mercado Pago? crea preferencia con el
                                  token del restaurante
◄──────────── { order_number, public_token, checkout_url? }
```

- **Precios:** el navegador nunca envía precios. El total que se guarda y se cobra es el que calcula el servidor.
- **Duplicados:** restricción única `(restaurant_id, idempotency_key)`. Un reintento devuelve el mismo pedido.
- **Copia histórica:** `order_items` y `order_item_options` guardan nombre y precio al momento de la compra.
- **Seguimiento:** el cliente consulta con un `public_token` (UUID aleatorio) mediante una función que solo devuelve campos públicos. Nadie puede listar pedidos de otros.

## Pagos con Mercado Pago (Marketplace)

1. CraftCode crea una aplicación en Mercado Pago Developers (Client ID, Client Secret, clave de webhooks).
2. Cada restaurante pulsa **Conectar Mercado Pago** en su panel → OAuth → la función `mp-oauth` cambia el `code` por `access_token`/`refresh_token` del vendedor.
3. Los tokens se cifran (AES-GCM, `TOKEN_ENCRYPTION_KEY`) y se guardan en el esquema `private`, que no está expuesto por la API. Se renuevan antes de vencer.
4. `create-order` crea la preferencia de Checkout Pro **con el token del restaurante**: `external_reference = order.id`, `notification_url` al webhook, `marketplace_fee` opcional.
5. `mp-webhook`:
   - verifica la firma `x-signature` (HMAC-SHA256 con la clave secreta);
   - registra el evento en `webhook_events` (idempotente);
   - **consulta el pago en la API de Mercado Pago** (nunca confía en el cuerpo del aviso);
   - actualiza `payments` (único por `mp_payment_id`) y `orders.payment_status` sin retroceder estados.
6. La página de regreso (`back_urls`) **solo muestra** el estado guardado. Regresar a "éxito" no marca nada como pagado.

Estados de pago: `pending`, `approved`, `rejected`, `cancelled`, `refunded`. Un pedido con pago en línea no puede avanzar de "Recibido" hasta que el pago esté `approved`.

## Base de datos (Fase 4)

Tablas: `plans`, `subscriptions`, `restaurants`, `restaurant_hours`, `restaurant_users`, `profiles`, `categories`, `products`, `product_options`, `product_option_values`, `coupons`, `addresses`, `orders`, `order_items`, `order_item_options`, `order_status_history`, `payments`, `webhook_events`, `audit_log`, y `private.mp_credentials`.

- Todas las tablas de un restaurante llevan `restaurant_id` (también las hijas, para que RLS e índices sean directos).
- Enums de Postgres para estados; `check` para importes ≥ 0, rangos de opciones y formato de slug.
- Número de pedido consecutivo por restaurante (`#1042`), asignado en el servidor.

### Seguridad (RLS)

- Funciones `security definer`: `is_superadmin()`, `has_restaurant_role(restaurant_id, roles[])`.
- **Público (anon):** solo lee restaurantes activos y su menú activo. No puede leer pedidos, clientes, cupones ni pagos.
- **Staff:** lee y actualiza pedidos de su restaurante. **Owner/Admin:** además gestiona menú, cupones, horarios, usuarios y ajustes.
- **Superadmin:** gestiona todos los restaurantes, planes y suscripciones.
- Escrituras sensibles (crear pedidos, pagos, credenciales) solo desde Edge Functions con service role.
- Storage: bucket `menu` con lectura pública y escritura solo en `restaurant_id/…` para owner/admin.
- Límites del plan (productos, usuarios, pedidos al mes) se aplican con triggers y en `create-order`.

## Diseño

Dos identidades sobre los mismos tokens semánticos (`bg-surface`, `text-ink`, `bg-brand`…):

- **Tienda (`.theme-store`):** cálida y editorial. Newsreader para títulos, Onest para la interfaz. El color de acento (`--brand`) lo define cada restaurante.
- **Panel (`.theme-admin`):** neutra y densa. Geist y Geist Mono. Lima `#d4f53c` solo para indicar "en vivo".
- Movimiento: 150–250 ms, `ease-out`, respeta `prefers-reduced-motion`.
