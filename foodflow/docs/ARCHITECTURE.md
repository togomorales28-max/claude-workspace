# FoodFlow — Arquitectura técnica

Plataforma SaaS multi-restaurante de CraftCode: menú digital, pedidos, pago por transferencia bancaria y panel de pedidos en tiempo real.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Frontend | React 18 + Vite 6 + TypeScript estricto + Tailwind 4 | Requisito del proyecto; mismas versiones que FORGE en este repositorio. |
| Backend | Supabase: Postgres, Auth, Realtime, Storage y Edge Functions (Deno) | Un solo proveedor; RLS aísla a cada restaurante en la base de datos. |
| Hosting | Vercel (estático). Netlify también sirve. | El hosting no guarda secretos: la lógica privada vive en Postgres y Edge Functions. |
| Moneda / país | MXN, `es-MX`, `America/Mexico_City` por defecto | Configurable por restaurante (`currency`, `timezone`). |
| Pagos | **Solo transferencia bancaria (SPEI)**, confirmada por el restaurante | Sin comisiones de pasarela; el dinero llega directo a la cuenta de cada restaurante. |
| Cuentas | Sin registro público; CraftCode crea las cuentas | Nadie puede crearse un acceso al panel por su cuenta. |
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
│  ├─ components/ui/       sistema de diseño
│  ├─ lib/                 env, cliente Supabase, utilidades
│  └─ styles/              tokens de diseño y los dos temas
├─ supabase/
│  ├─ config.toml          configuración local (Auth, Storage, funciones)
│  ├─ migrations/          esquema, seguridad, funciones, storage/realtime
│  ├─ seed.sql             planes + restaurante de demostración "Burger Steak"
│  └─ functions/
│     ├─ _shared/domain/   lógica de negocio pura, compartida navegador ↔ servidor
│     ├─ _shared/*.ts      utilidades HTTP, cliente admin, carga de menú
│     ├─ create-order/     crea pedidos (precios del servidor)
│     ├─ payment-proof/    recibe comprobantes de transferencia
│     └─ manage-users/     altas de equipo y restaurantes (API de administración de Auth)
├─ scripts/create-user.mjs alta de usuarios (superadmin, dueño, admin, empleado)
├─ tests/domain/           pruebas unitarias (Vitest)
├─ tests/integration/      pruebas contra Supabase local: pedidos, RLS, roles, cuentas
└─ tests/e2e/              flujo completo en iPhone y Android (Playwright)
```

### Lógica de dominio compartida

`supabase/functions/_shared/domain/` se importa desde el navegador con el alias `@shared` y desde Deno con rutas relativas. No depende de React, DOM, Node ni Deno.

| Módulo | Responsabilidad |
| --- | --- |
| `pricing.ts` | Valida productos, opciones (mín./máx., agotadas, repetidas), cantidades, entrega, pedido mínimo y cupones; calcula subtotal, envío, descuento y total. |
| `hours.ts` | Abierto/cerrado en la zona horaria del restaurante, turnos que cruzan la medianoche, próxima apertura. |
| `orderStatus.ts` | Máquina de estados del pedido y textos para el cliente. |
| `payments.ts` | Estados de pago, regla "no preparar sin pago", validación de CLABE, concepto de transferencia. |
| `schemas.ts` | Contrato de la petición de checkout (sin precios). |
| `money.ts`, `slug.ts` | Formato de moneda y URLs de restaurante. |

## Flujo de pedido

```
Navegador                       Edge Function create-order                  Postgres
─────────                       ──────────────────────────                  ────────
ids + cantidades + opciones
+ idempotency_key  ───────────► valida esquema (zod)
                                restaurante activo, aceptando pedidos,
                                abierto y con cuenta bancaria
                                lee menú y cupón ─────────────────────────► (service role)
                                computeOrder()  ← precios del servidor
                                create_order_internal() ──────────────────► una transacción:
                                                                             idempotencia, límite del plan,
                                                                             anti-abuso, totales, cupón,
                                                                             folio, pedido, dirección,
                                                                             copia de productos, pago, historial
◄──────── { order_number, public_token, total }
```

- **Precios:** el navegador nunca envía precios. Postgres vuelve a comprobar que las líneas sumen el subtotal y que `total = subtotal − descuento + envío` (también como `check` en la tabla).
- **Duplicados:** restricción única `(restaurant_id, idempotency_key)`; dos envíos simultáneos devuelven el mismo pedido.
- **Copia histórica:** `order_items` y `order_item_options` guardan nombre y precio al momento de la compra.
- **Anti-abuso:** máximo 5 pedidos por teléfono cada 10 minutos por restaurante.
- **Seguimiento:** `get_order_tracking(public_token)` devuelve solo campos públicos. El token es un UUID aleatorio; el número de pedido no sirve para consultar.

## Pago por transferencia

1. El restaurante registra su cuenta (banco, titular, CLABE validada con dígito verificador) en `restaurant_bank_accounts`. Esa tabla no es pública.
2. Al terminar el pedido, el cliente ve el total, la CLABE y el concepto `PEDIDO 1042`. Los datos bancarios solo se devuelven mientras el pago está pendiente.
3. El cliente sube su comprobante con `payment-proof`:
   - se valida el tipo real del archivo por sus bytes (JPG, PNG, WEBP o PDF; un HTML renombrado a `.png` se rechaza);
   - máximo 5 MB y 5 envíos por pedido;
   - se guarda en el bucket **privado** `payment-proofs/<restaurante>/<pedido>/…`; el equipo lo ve con URL firmada.
4. El restaurante revisa su banca y usa `review_payment()`:
   - **Aprobar:** con la clave de rastreo SPEI opcional, que es **única por restaurante**, así una misma transferencia no puede pagar dos pedidos.
   - **Rechazar:** con un motivo obligatorio. El cliente lo ve y puede reenviar el comprobante.
   - **Reembolsar:** solo dueño o administrador.
5. **Regla de cobro:** el pedido se puede *aceptar* sin pago, pero no pasar a *Preparando* hasta que el pago esté aprobado.

Estados de pago: `pending → approved | rejected`, `rejected → pending | approved`, `approved → refunded`; al cancelar el pedido, un pago pendiente pasa a `cancelled`. Cada revisión queda en `audit_log`.

> Una transferencia SPEI no se puede verificar automáticamente sin un convenio con un banco o un proveedor de conciliación. La confirmación es manual por diseño y queda registrada.

## Base de datos

Tablas (`public`): `profiles`, `plans`, `subscriptions`, `restaurants`, `restaurant_hours`, `restaurant_bank_accounts`, `restaurant_users`, `categories`, `products`, `product_options`, `product_option_values`, `coupons`, `orders`, `addresses`, `order_items`, `order_item_options`, `order_status_history`, `payments`, `audit_log`. Privada: `private.order_counters`.

- Toda tabla de un restaurante lleva `restaurant_id`. Las tablas hijas usan llaves foráneas compuestas `(id, restaurant_id)`, así es imposible enlazar un producto con la categoría u opción de otro restaurante.
- Enums de Postgres para estados; `check` en importes, formatos (slug, CLABE, teléfono, cupón, color) y rangos.
- Folio consecutivo por restaurante (desde 1001), asignado con bloqueo de fila.

### Seguridad

| Quién | Puede |
| --- | --- |
| Público (anon) | Leer restaurantes activos, horario y menú activo. Consultar *su* pedido con el token. Nada más. |
| Empleado (`staff`) | Ver pedidos, pagos, cupones y cuenta de su restaurante; cambiar estado de pedidos; aprobar o rechazar pagos; marcar productos agotados. |
| Admin / Dueño | Además: menú, categorías, opciones, cupones, horario, ajustes, cuenta bancaria, fotos y reembolsos. El dueño administra el equipo. |
| Superadmin (CraftCode) | Todos los restaurantes, planes, suscripciones, URL y estado (suspender/activar), estadísticas globales. |
| service_role | Solo Edge Functions y scripts del servidor. |

- RLS activo en todas las tablas. Las funciones auxiliares (`private.is_member`, `is_manager`, `is_superadmin`) son `security definer` en un esquema que la API no expone.
- Privilegios mínimos: se revocan los permisos por defecto de Supabase y se conceden tabla por tabla. `orders`, `payments` y el historial no aceptan escrituras directas desde el navegador. Se modifican solo con `update_order_status()` y `review_payment()`, que validan transiciones y permisos.
- `profiles.platform_role` no es editable por el usuario (permiso por columna). La URL y el estado del restaurante solo los cambia CraftCode (trigger).
- Límites del plan: productos y usuarios con triggers, pedidos al mes en `create_order_internal()`.
- Storage:
  - `menu-images`: lectura pública; solo el dueño o admin escribe en `<restaurant_id>/…`.
  - `payment-proofs`: privado; solo lectura para el equipo del restaurante.
- Auth: sin registro público. Las cuentas se crean con `npm run user:create` (service role).

Funciones RPC:
- Panel: `update_order_status`, `review_payment`, `set_product_availability`, `save_product_options` (transaccional), `reorder_items`, `set_restaurant_hours`, `restaurant_stats`, `restaurant_daily_sales`, `restaurant_members`, `my_role`.
- CraftCode: `platform_stats`, `platform_users`, `is_platform_admin`.
- Público: `get_order_tracking` (por token), `check_coupon` (solo el código escrito).

Promociones "N por $X": `products.promo_quantity/promo_price`. El motor suma todas las líneas del mismo producto (aunque lleven indicaciones distintas) y reparte el descuento en enteros; `order_items.promo_discount` lo guarda y el `check` de la tabla exige `line_total = unit_price × quantity − promo_discount`.

Cuentas: no hay registro público. `manage-users` valida el token de quien llama y su rol:
- el dueño agrega cualquier rol;
- un administrador solo agrega empleados;
- solo CraftCode crea restaurantes o cambia contraseñas.

PWA:
- El panel usa `manifest.webmanifest`.
- La tienda genera su propio manifiesto con el nombre, el color y el logo del restaurante.
- El `sw.js` guarda en caché los archivos con hash y las fotos, y nunca las respuestas de Supabase.

Realtime: `orders` y `payments` están en la publicación `supabase_realtime`. Cada usuario solo recibe los eventos que RLS le deja leer.

## Diseño

Dos identidades sobre los mismos tokens semánticos (`bg-surface`, `text-ink`, `bg-brand`…):

- **Tienda (`.theme-store`):** cálida y editorial. Newsreader para títulos, Onest para la interfaz. El color de acento (`--brand`) lo define cada restaurante.
- **Panel (`.theme-admin`):** neutra y densa. Geist y Geist Mono. Lima `#d4f53c` solo para indicar "en vivo".
- Movimiento: 150–250 ms, `ease-out`, respeta `prefers-reduced-motion`.
