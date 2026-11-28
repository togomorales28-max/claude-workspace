# FoodFlow

Plataforma SaaS de CraftCode para que los restaurantes reciban pedidos desde el celular de sus clientes, cobren por transferencia bancaria y gestionen todo en un panel en tiempo real.

- Tienda del restaurante: `/r/:slug` (demo: `/r/burguer-steak`)
- Panel del restaurante: `/admin`
- Panel CraftCode (superadmin): `/platform`

Arquitectura, seguridad y flujo de pago: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Estado

| Fase | Estado |
| --- | --- |
| 1. Arquitectura y estructura | ✅ |
| 4. Base de datos, seguridad y backend de Supabase | ✅ (adelantada) |
| 2. Diseño visual y tienda | Pendiente |
| 3. Menú, carrito y pedidos (interfaz) | Pendiente |
| 5. Panel y pedidos en tiempo real | Pendiente |
| 6. Pago por transferencia (interfaz) | Backend listo |
| 7. Panel superadministrador | Backend listo |
| 8. Seguridad, pruebas y optimización | En curso |
| 9. Producción y documentación | Pendiente |

## Desarrollo local

Requisitos: Node 22 y Docker.

```bash
cd foodflow
npm install
npm run db:start            # Supabase local (Postgres, Auth, Storage, Realtime)
npm run db:reset            # aplica migraciones + datos de demostración
npm run functions:serve     # Edge Functions en http://127.0.0.1:54321/functions/v1
cp .env.example .env.local  # VITE_SUPABASE_URL=http://127.0.0.1:54321 y la PUBLISHABLE_KEY de `npx supabase status`
npm run dev                 # http://localhost:5173
```

Crear usuarios (la URL y la service role salen de `npx supabase status`):

```bash
export SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=…
npm run user:create -- --email tu@correo.com --password '…' --name "Tu nombre" --superadmin
npm run user:create -- --email dueno@burguersteak.com --password '…' --restaurant burguer-steak --role owner
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck + build de producción en `dist/` |
| `npm test` | Pruebas unitarias del dominio |
| `npm run test:db` | Pruebas de integración contra Supabase local (pedidos, RLS, roles, Storage) |
| `npm run lint` | ESLint |
| `npm run check` | Typecheck + lint + pruebas unitarias + build |

## Publicar en Supabase (producción)

1. Crea un proyecto en [supabase.com](https://supabase.com) (región sugerida: `us-east-1`).
2. Enlaza y aplica el esquema:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-del-proyecto>
   npx supabase db push                         # migraciones
   psql "<connection string>" -f supabase/seed.sql   # opcional: planes + demo
   ```
   Si no usas el seed, crea al menos los planes desde el panel CraftCode o con SQL.
3. Funciones y ajustes:
   ```bash
   npx supabase functions deploy create-order --no-verify-jwt
   npx supabase functions deploy payment-proof --no-verify-jwt
   npx supabase secrets set ALLOWED_ORIGINS=https://tu-dominio.com
   ```
4. En el dashboard → **Authentication → Sign In / Providers**:
   - desactiva **Allow new users to sign up**, porque las cuentas las crea CraftCode;
   - en **URL Configuration**, pon tu dominio como Site URL.
5. Crea tu usuario superadmin con `npm run user:create` usando la URL del proyecto y la **service role** (Project Settings → API). Nunca pongas la service role en Vercel ni en `.env.local`.
6. En Vercel: directorio raíz `foodflow`, variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable) y `VITE_PUBLIC_SITE_URL`.

## Variables de entorno

- `foodflow/.env.example`: valores **públicos** del navegador (`VITE_*`).
- `foodflow/supabase/functions/.env.example`: ajustes del servidor. La service role la inyecta Supabase; nunca lleva prefijo `VITE_` ni se sube al repositorio.

## Nota: entornos con proxy TLS

Si `functions serve` falla con `invalid peer certificate` (el contenedor no confía en el certificado de un proxy corporativo), sirve las funciones con Deno y apunta las pruebas a ellas:

```bash
cd supabase/functions
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=… DENO_SERVE_ADDRESS=tcp:127.0.0.1:8101 \
  npx deno@2 run --allow-net --allow-env --allow-read create-order/index.ts
# (igual con payment-proof en el puerto 8102)
FF_FUNCTION_URLS="create-order=http://127.0.0.1:8101,payment-proof=http://127.0.0.1:8102" npm run test:db
```
