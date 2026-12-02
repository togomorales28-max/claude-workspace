import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { env } from '@/lib/env';
import { RouteError } from './RouteError';
import { NotFound } from './NotFound';

const storefront = () => import('@/apps/storefront/StorefrontApp').then((m) => ({ Component: m.StorefrontApp }));
const admin = () => import('@/apps/admin/AdminApp').then((m) => ({ Component: m.AdminApp }));

/**
 * Cada área se descarga por separado: quien entra a la tienda de un restaurante
 * nunca descarga el código del panel ni el del superadministrador.
 */
const platformRoutes: RouteObject[] = [
  { path: '/', lazy: () => import('./Home').then((m) => ({ Component: m.Home })) },
  { path: '/r/:slug/*', lazy: storefront },
  { path: '/admin/*', lazy: admin },
  { path: '/platform/*', lazy: () => import('@/apps/platform/PlatformApp').then((m) => ({ Component: m.PlatformApp })) },
  { path: '*', Component: NotFound },
];

/** Edición de un solo restaurante: su tienda en la raíz y su panel en /admin. */
const singleRoutes: RouteObject[] = [
  { path: '/admin/*', lazy: admin },
  { path: '/r/*', element: <Navigate to="/" replace /> },
  { path: '/platform/*', element: <Navigate to="/" replace /> },
  { path: '/*', lazy: storefront },
];

/** App del panel (Android): solo el panel del restaurante. */
const panelRoutes: RouteObject[] = [
  { path: '/admin/*', lazy: admin },
  { path: '*', element: <Navigate to="/admin" replace /> },
];

export const router = createBrowserRouter([
  { errorElement: <RouteError />, children: env.appMode === 'panel' ? panelRoutes : env.singleRestaurant ? singleRoutes : platformRoutes },
]);
