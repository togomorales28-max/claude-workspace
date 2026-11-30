# FoodFlow

Plataforma SaaS de CraftCode para que los restaurantes reciban pedidos desde el celular de sus clientes, cobren por transferencia bancaria (SPEI) y operen todo desde un panel en tiempo real. Los clientes **no instalan nada**: abren un enlace o escanean un QR desde iPhone o Android.

| Área | Ruta | Para quién |
| --- | --- | --- |
| Tienda | `/r/:slug` (ej. `/r/burger-steak`) | Clientes del restaurante |
| Panel del restaurante | `/admin` | Dueño, administradores y empleados |
| Panel CraftCode | `/platform` | Superadministrador |

Arquitectura, seguridad y flujo de pago: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Qué incluye

**Tienda (cliente)**
- Portada, logo, horario con estado abierto o cerrado, contacto por WhatsApp o teléfono y ubicación en Google Maps.
- Menú por categorías, buscador, "Lo más pedido" y productos agotados.
- Personalización: tamaños, sabores, salsas, extras con costo, ingredientes que se pueden quitar e indicaciones.
- Carrito persistente, promociones "3 por $X", cupones, recoger o domicilio y pedido mínimo.
- Pago por transferencia: CLABE, monto y concepto con botón de copiar, y subida del comprobante.
- Seguimiento del pedido en tiempo real, con contacto al restaurante.
- Instalable como app con el nombre y el logo del restaurante (PWA).

**Panel del restaurante**
- Pedidos en tiempo real con aviso sonoro y vibración.
- Tablero por estado y filtros por fecha, estado y número.
- Revisión de comprobantes: confirmar, rechazar con motivo o registrar un reembolso. La clave de rastreo no se puede repetir.
- Estados: Recibido → Aceptado → Preparando → Listo → En camino → Entregado, o Cancelado. No deja preparar sin pago confirmado.
- Aviso al cliente por WhatsApp con un mensaje ya escrito.
- Resumen: pedidos, ventas cobradas, pendientes, por cobrar, ticket promedio, más vendidos y ventas por día.
- Menú: productos, fotos, precios, opciones, promociones, agotados, visibilidad, orden y categorías.
- Ajustes: datos, logo, portada, color, recoger o domicilio, costos, horario y cuenta bancaria (CLABE validada).
- Cupones, equipo con roles, y Compartir: enlace, QR y textos para WhatsApp, Facebook y Google Maps.

**Panel CraftCode**
- Estadísticas de la plataforma.
- Alta de restaurantes con su dueño; editar, suspender o activar; plan y suscripción.
- Planes con límites (productos, usuarios y pedidos al mes) y usuarios con cambio de contraseña.

## Producción (ya configurada)

| Recurso | Valor |
| --- | --- |
| Proyecto Supabase | `foodflow` · ref `mlahhzjtstfiuxhyobhr` · región `us-west-1` |
| Base de datos | Migraciones 1–6 aplicadas, más los datos de Burger Steak |
| Edge Functions | `create-order`, `payment-proof`, `manage-users` |
| Variables públicas | `foodflow/.env.production` (URL y clave publicable; seguras en el navegador) |

### Pasos que debe hacer el dueño de la cuenta

1. **Desactivar el registro público:** Supabase → Authentication → Sign In / Providers → desactiva *Allow new users to sign up*. Las cuentas las crea CraftCode.
2. **Crear tu cuenta de superadministrador:**
   - En Supabase → Authentication → Users → *Add user*, captura tu correo y contraseña y marca *Auto confirm*.
   - Después, en SQL Editor, ejecuta:
     ```sql
     update public.profiles set platform_role = 'superadmin'
     where id = (select id from auth.users where email = 'TU_CORREO');
     ```
3. **Publicar el sitio en Vercel:**
   - Importa el repositorio y usa `foodflow` como *Root Directory*. Vercel detecta Vite y usa `vercel.json`.
   - Opcional: la variable `VITE_PUBLIC_SITE_URL` con tu dominio, para los enlaces y el QR.
4. **Ajustar Auth a tu dominio:** Supabase → Authentication → URL Configuration → *Site URL* = tu dominio (por ejemplo, `https://foodflow.mx`), y agrega `https://foodflow.mx/admin/restablecer` en *Redirect URLs*.
5. **Restringir el origen de las funciones (recomendado):** Edge Functions → Secrets → `ALLOWED_ORIGINS=https://tu-dominio`.
6. **Dar de alta al dueño de Burger Steak:** en `/platform` → Usuarios, o desde su restaurante en Equipo. Él captura su CLABE real en Ajustes → Cuenta para transferencias; hoy tiene una cuenta de demostración que no existe.

## Desarrollo local

Requisitos: Node 22 y Docker.

```bash
cd foodflow
npm install
npm run db:start            # Supabase local
npm run db:reset            # migraciones + Burger Steak
npm run functions:serve     # Edge Functions
cp .env.example .env.local  # VITE_SUPABASE_URL=http://127.0.0.1:54321 y la clave de `npx supabase status`
npm run dev                 # http://localhost:5173
```

Para crear usuarios, toma la URL y la service role de `npx supabase status`, o de Project Settings → API en producción:

```bash
export SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=…
npm run user:create -- --email tu@correo.com --password '…' --name "Tu nombre" --superadmin
npm run user:create -- --email dueno@restaurante.com --password '…' --restaurant burger-steak --role owner
```

| Comando | Qué hace |
| --- | --- |
| `npm run check` | Typecheck + lint + pruebas unitarias + build |
| `npm test` | 69 pruebas del motor de precios, horarios, estados y pagos |
| `npm run test:db` | 49 pruebas contra Supabase local: pedidos, RLS entre restaurantes, roles, Storage y cuentas |
| `npm run e2e` | Flujo completo en iPhone y Android (Playwright): cliente pide → panel confirma pago → cliente ve el avance |

## Publicar cambios de base de datos y funciones

```bash
npx supabase login
npx supabase link --project-ref mlahhzjtstfiuxhyobhr
npx supabase db push            # solo migraciones nuevas
npx supabase functions deploy create-order --no-verify-jwt
npx supabase functions deploy payment-proof --no-verify-jwt
npx supabase functions deploy manage-users --no-verify-jwt
```

> Las migraciones 1–6 se aplicaron con la integración de Supabase (no con la CLI). Antes del primer `db push`, ejecuta `npx supabase migration repair --status applied 20261128000001 20261128000002 20261128000003 20261128000004 20261129000005 20261130000006` para que la CLI no intente aplicarlas de nuevo.

## Nuevo restaurante

1. En `/platform` → Restaurantes → **Registrar**: nombre, URL, plan y dueño.
2. El dueño entra a `/admin` y carga logo, menú con fotos, horario y CLABE.
3. En **Compartir** descarga su QR y copia el texto para su WhatsApp Business.

## Nota: entornos con proxy TLS

Si `functions serve` falla con `invalid peer certificate`, sirve cada función con Deno y apunta las pruebas a ellas:

```bash
cd supabase/functions
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=… DENO_SERVE_ADDRESS=tcp:127.0.0.1:8101 \
  npx deno@2 run --allow-net --allow-env --allow-read create-order/index.ts   # 8102 payment-proof, 8103 manage-users
FF_FUNCTION_URLS="create-order=http://127.0.0.1:8101,payment-proof=http://127.0.0.1:8102,manage-users=http://127.0.0.1:8103" npm run test:db
```

En el navegador, `VITE_FUNCTIONS_URL` apunta a otro host de funciones.
