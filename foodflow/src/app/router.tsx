import { createBrowserRouter } from 'react-router-dom';
import { RouteError } from './RouteError';
import { NotFound } from './NotFound';

/**
 * Cada área se descarga por separado: quien entra a la tienda de un restaurante
 * nunca descarga el código del panel ni el del superadministrador.
 */
export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: '/', lazy: () => import('./Home').then((m) => ({ Component: m.Home })) },
      { path: '/r/:slug/*', lazy: () => import('@/apps/storefront/StorefrontApp').then((m) => ({ Component: m.StorefrontApp })) },
      { path: '/admin/*', lazy: () => import('@/apps/admin/AdminApp').then((m) => ({ Component: m.AdminApp })) },
      { path: '/platform/*', lazy: () => import('@/apps/platform/PlatformApp').then((m) => ({ Component: m.PlatformApp })) },
      { path: '*', Component: NotFound },
    ],
  },
]);
