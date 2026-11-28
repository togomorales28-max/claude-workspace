# FoodFlow

Plataforma SaaS de CraftCode para que los restaurantes reciban pedidos y pagos desde el celular de sus clientes, con un panel de pedidos en tiempo real.

- Tienda del restaurante: `/r/:slug`
- Panel del restaurante: `/admin`
- Panel CraftCode (superadmin): `/platform`

Arquitectura y decisiones: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Estado

| Fase | Estado |
| --- | --- |
| 1. Arquitectura y estructura | ✅ |
| 2. Diseño visual y tienda | Pendiente |
| 3. Menú, carrito y pedidos | Pendiente |
| 4. Base de datos y autenticación | Pendiente |
| 5. Panel y pedidos en tiempo real | Pendiente |
| 6. Mercado Pago y webhooks | Pendiente |
| 7. Panel superadministrador | Pendiente |
| 8. Seguridad, pruebas y optimización | Pendiente |
| 9. Producción y documentación | Pendiente |

## Desarrollo

Requisitos: Node 22.

```bash
cd foodflow
npm install
cp .env.example .env.local   # completar con los datos de Supabase
npm run dev                  # http://localhost:5173
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck + build de producción en `dist/` |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run lint` | ESLint |
| `npm run check` | Todo lo anterior, igual que CI |

Comprobar que la lógica compartida compila para las Edge Functions:

```bash
cd supabase/functions && npx deno@2 check _shared/domain/index.ts
```

## Variables de entorno

- `foodflow/.env.example`: valores **públicos** del navegador (`VITE_*`).
- `foodflow/supabase/functions/.env.example`: **secretos** del servidor (Mercado Pago, cifrado). Nunca llevan prefijo `VITE_` ni se suben al repositorio.
