import { useEffect, useState } from 'react';
import { env } from '@/lib/env';
import { Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Store } from 'lucide-react';
import { AuthProvider, useAuth } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/env';
import { getSupabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/api';
import { BuildStatus } from '@/components/BuildStatus';
import { LoginPage, ResetPasswordPage } from '@/components/auth/LoginPage';
import { Button, Spinner } from '@/components/ui';
import { ErrorState } from '@/components/ui/Controls';
import { RestaurantProvider, type AdminRestaurant, type AdminRole } from './context';
import { AdminLayout } from './AdminLayout';
import { OrdersPage } from './OrdersPage';
import { DashboardPage } from './DashboardPage';
import { MenuAdminPage } from './MenuAdminPage';
import { SettingsPage } from './SettingsPage';
import { CouponsPage } from './CouponsPage';
import { TeamPage } from './TeamPage';
import { SharePage } from './SharePage';

/** En iPhone/iPad "Agregar a inicio" toma el ícono y el nombre de estas etiquetas. */
function usePanelHomeScreen() {
  useEffect(() => {
    const set = (sel: string, attr: string, value: string, make: () => HTMLElement) => {
      let el = document.head.querySelector<HTMLElement>(sel);
      if (!el) {
        el = make();
        document.head.appendChild(el);
      }
      const prev = el.getAttribute(attr);
      el.setAttribute(attr, value);
      return () => { if (prev !== null) el!.setAttribute(attr, prev); };
    };
    const undo = [
      set('link[rel="apple-touch-icon"]', 'href', '/icons/panel-apple-touch-icon.png', () => Object.assign(document.createElement('link'), { rel: 'apple-touch-icon' })),
      set('meta[name="apple-mobile-web-app-title"]', 'content', env.appName === 'FoodFlow' ? 'FoodFlow' : `Panel ${env.appName}`, () => {
        const m = document.createElement('meta');
        m.name = 'apple-mobile-web-app-title';
        return m;
      }),
      set('link[rel="manifest"]', 'href', '/manifest.webmanifest', () => Object.assign(document.createElement('link'), { rel: 'manifest' })),
    ];
    return () => undo.forEach((u) => u());
  }, []);
}

export function AdminApp() {
  usePanelHomeScreen();
  if (!isSupabaseConfigured) return <BuildStatus area="Panel del restaurante" phase="Configuración" />;
  return (
    <div data-theme-root className="theme-admin min-h-dvh bg-canvas text-ink">
      <AuthProvider>
        <Routes>
          <Route path="restablecer" element={<ResetPasswordPage />} />
          <Route path="*" element={<Gate />} />
        </Routes>
      </AuthProvider>
    </div>
  );
}

function Gate() {
  const auth = useAuth();
  if (auth.status === 'loading') return <FullSpinner />;
  if (auth.status === 'signed-out') return <LoginPage area="Panel del restaurante" />;
  return (
    <Routes>
      <Route index element={<Picker />} />
      <Route path=":restaurantId/*" element={<RestaurantScope />} />
    </Routes>
  );
}

function Picker() {
  const { memberships, isSuperadmin, signOut, profile } = useAuth();
  if (memberships.length === 1) return <Navigate to={`${memberships[0]!.restaurant_id}/pedidos`} replace />;
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Hola{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}</h1>
      {memberships.length === 0 ? (
        <p className="mt-2 text-ink-2">
          Tu cuenta todavía no tiene un restaurante asignado.{' '}
          {isSuperadmin ? <>Entra al <Link to="/platform" className="font-medium underline">panel CraftCode</Link> para administrar restaurantes.</> : 'Pide al dueño del restaurante que te agregue a su equipo.'}
        </p>
      ) : (
        <>
          <p className="mt-2 text-ink-2">Elige un restaurante.</p>
          <ul className="mt-6 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
            {memberships.map((m) => (
              <li key={m.restaurant_id}>
                <Link to={`${m.restaurant_id}/pedidos`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-sunken">
                  <span className="grid size-9 place-items-center rounded-control bg-sunken"><Store className="size-4" /></span>
                  <span className="flex-1 font-medium">{m.restaurant.name}</span>
                  <span className="text-xs text-ink-3">{ROLE_LABEL[m.role]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {isSuperadmin && memberships.length > 0 && <Link to="/platform" className="mt-6 block text-sm font-medium underline">Panel CraftCode</Link>}
      <Button variant="ghost" className="mt-8" onClick={signOut}>Cerrar sesión</Button>
    </main>
  );
}

export const ROLE_LABEL: Record<AdminRole, string> = { owner: 'Dueño', admin: 'Administrador', staff: 'Empleado', superadmin: 'CraftCode' };

function RestaurantScope() {
  const { restaurantId = '' } = useParams();
  const [state, setState] = useState<{ restaurant: AdminRestaurant; role: AdminRole } | null | 'error' | 'forbidden'>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let alive = true;
    const db = getSupabase();
    Promise.all([
      db.from('restaurants').select('*').eq('id', restaurantId).maybeSingle(),
      db.rpc('my_role', { p_restaurant_id: restaurantId }),
    ])
      .then(([r, role]) => {
        if (!alive) return;
        if (r.error || role.error) throw r.error ?? role.error;
        if (!r.data || !role.data) return setState('forbidden');
        setState({ restaurant: r.data as AdminRestaurant, role: role.data as AdminRole });
      })
      .catch((e) => {
        if (!alive) return;
        setMessage(errorMessage(e));
        setState('error');
      });
    return () => { alive = false; };
  }, [restaurantId]);

  if (state === null) return <FullSpinner />;
  if (state === 'error') return <ErrorState message={message} onRetry={() => window.location.reload()} />;
  if (state === 'forbidden') return <Navigate to="/admin" replace />;

  return (
    <RestaurantProvider restaurant={state.restaurant} role={state.role}>
      <AdminLayout>
        <Routes>
          <Route index element={<Navigate to="pedidos" replace />} />
          <Route path="pedidos" element={<OrdersPage />} />
          <Route path="resumen" element={<DashboardPage />} />
          <Route path="menu" element={<MenuAdminPage />} />
          <Route path="ajustes" element={<SettingsPage />} />
          <Route path="cupones" element={<CouponsPage />} />
          <Route path="equipo" element={<TeamPage />} />
          <Route path="compartir" element={<SharePage />} />
          <Route path="*" element={<Navigate to="pedidos" replace />} />
        </Routes>
      </AdminLayout>
    </RestaurantProvider>
  );
}

function FullSpinner() {
  return <div className="grid min-h-dvh place-items-center text-ink-3"><Spinner className="size-6" /></div>;
}
