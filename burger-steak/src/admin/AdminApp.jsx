import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ClipboardList, Download, ExternalLink, LayoutGrid, LogOut, Settings, Shield, Store, UserRound } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, errorMessage } from '../lib/api';
import { config, storeUrl } from '../lib/config';
import { asset } from '../lib/base';
import { scheduleStatus, storeStatus } from '../lib/dates';
import { isValidWhatsApp, toWhatsAppNumber } from '../lib/whatsapp';
import { Button, Field, FullScreenLoader, Input, Switch, cx, useDocumentTitle, useToast } from '../components/ui';
import { InstallButton } from '../components/install';
import { useInstall } from '../lib/pwa';
import OrdersBoard from './OrdersBoard';
import MenuManager from './MenuManager';
import SettingsPage from './SettingsPage';
import AccountPage from './AccountPage';

const RestaurantContext = createContext(null);
export const useRestaurant = () => useContext(RestaurantContext);

const SELECTED_KEY = 'bs.admin.restaurant';

export default function AdminApp() {
  const { memberships, isSuperadmin, setupError, profile } = useAuth();
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem(SELECTED_KEY));

  useEffect(() => {
    // Manifest del panel para "Agregar a pantalla de inicio".
    // Solo el panel es instalable: si se entró por la tienda, se agrega su manifest al abrirlo.
    let link = document.querySelector('link[rel="manifest"]');
    const created = !link;
    if (created) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.setAttribute('href', asset('/manifest-panel.webmanifest'));
    return () => {
      if (created) link.remove();
    };
  }, []);

  // Por defecto, el restaurante principal de esta app (Burger Steak).
  const current =
    memberships.find((m) => m.restaurant_id === selectedId) ?? memberships.find((m) => m.restaurant?.slug === config.singleRestaurant) ?? memberships[0];

  if (!current) {
    if (isSuperadmin) return <Navigate to="/platform" replace />;
    return <CreateRestaurant error={setupError} defaultName={profile?.full_name} />;
  }

  return (
    <RestaurantShell
      key={current.restaurant_id}
      membership={current}
      memberships={memberships}
      onSwitch={(id) => {
        localStorage.setItem(SELECTED_KEY, id);
        setSelectedId(id);
      }}
    />
  );
}

function RestaurantShell({ membership, memberships, onSwitch }) {
  const { signOut, isSuperadmin, profile } = useAuth();
  const toast = useToast();
  const { installed } = useInstall();
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const rid = membership.restaurant_id;

  const load = useCallback(async () => {
    try {
      setState(await api.getRestaurant(rid));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [rid]);

  useEffect(() => {
    load();
  }, [load]);

  useDocumentTitle(state ? `Panel · ${state.restaurant.name}` : 'Panel', '#111110');

  const update = useCallback(
    async (patch) => {
      const restaurant = await api.updateRestaurant(rid, patch);
      setState((s) => ({ ...s, restaurant }));
      return restaurant;
    },
    [rid],
  );

  if (error)
    return (
      <div data-surface="panel" className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="font-semibold">No pudimos abrir el panel</p>
          <p className="mt-1 text-sm text-ink-2">{error}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button onClick={load}>Reintentar</Button>
            <Button variant="secondary" onClick={signOut}>
              Cerrar sesión
            </Button>
          </div>
        </div>
      </div>
    );
  if (!state) return <FullScreenLoader label="Abriendo panel…" />;

  const { restaurant } = state;
  const status = storeStatus(restaurant, state.hours);
  const manualOpen = restaurant.store_mode !== 'closed';

  const toggleStore = async (open) => {
    try {
      // Si está dentro del horario vuelve a modo automático; fuera de horario se abre manualmente.
      const inSchedule = scheduleStatus(state.hours, restaurant.timezone).open;
      await update({ store_mode: open ? (inSchedule ? 'auto' : 'open') : 'closed' });
      toast(open ? 'Tienda abierta: ya puedes recibir pedidos' : 'Tienda cerrada: no se reciben pedidos', open ? 'success' : 'neutral');
    } catch (e) {
      toast(errorMessage(e), 'danger');
    }
  };

  const nav = [
    { to: '/admin', end: true, label: 'Pedidos', icon: ClipboardList },
    { to: '/admin/menu', label: 'Menú', icon: LayoutGrid },
    { to: '/admin/ajustes', label: 'Ajustes', icon: Settings },
  ];

  return (
    <RestaurantContext.Provider value={{ ...state, rid, role: membership.role, update, reload: load, setState }}>
      <div data-surface="panel" className="min-h-dvh bg-canvas lg:pl-60">
        {/* Barra lateral (escritorio) */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface lg:flex">
          <div className="flex items-center gap-2.5 border-b border-line px-4 py-4">
            {restaurant.logo_url ? <img src={restaurant.logo_url} alt="" className="size-9 rounded-lg object-contain" /> : <Store className="size-6" />}
            <div className="min-w-0">
              <p className="truncate font-semibold">{restaurant.name}</p>
              <p className="truncate text-xs text-ink-3">{profile?.full_name || 'Panel'}</p>
            </div>
          </div>
          <nav className="flex-1 space-y-1 p-3">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) => cx('flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium', isActive ? 'bg-ink text-white' : 'text-ink-2 hover:bg-sunken hover:text-ink')}
              >
                <n.icon className="size-4" />
                {n.label}
              </NavLink>
            ))}
            {isSuperadmin && (
              <NavLink to="/platform" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-2 hover:bg-sunken hover:text-ink">
                <Shield className="size-4" /> Plataforma
              </NavLink>
            )}
          </nav>
          <div className="space-y-2 border-t border-line p-3">
            {memberships.length > 1 && (
              <select
                value={rid}
                onChange={(e) => onSwitch(e.target.value)}
                className="h-9 w-full rounded-lg bg-sunken px-2 text-sm"
                aria-label="Cambiar de restaurante"
              >
                {memberships.map((m) => (
                  <option key={m.restaurant_id} value={m.restaurant_id}>
                    {m.restaurant.name}
                  </option>
                ))}
              </select>
            )}
            <NavLink to="/admin/cuenta" className={({ isActive }) => cx('flex h-9 items-center gap-2 rounded-lg px-3 text-sm hover:bg-sunken hover:text-ink', isActive ? 'bg-sunken font-semibold text-ink' : 'text-ink-2')}>
              <UserRound className="size-4" /> Mi cuenta
            </NavLink>
            {!installed && (
              <NavLink to="/admin/instalar" className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-ink-2 hover:bg-sunken hover:text-ink">
                <Download className="size-4" /> Instalar app
              </NavLink>
            )}
            <a href={storeUrl(restaurant.slug)} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-ink-2 hover:bg-sunken hover:text-ink">
              <ExternalLink className="size-4" /> Ver mi tienda
            </a>
            <button type="button" onClick={signOut} className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-sm text-ink-2 hover:bg-sunken hover:text-ink">
              <LogOut className="size-4" /> Cerrar sesión
            </button>
          </div>
        </aside>

        {/* Barra superior */}
        <header className="sticky top-0 z-20 border-b border-line bg-surface/95 pt-safe backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
              {restaurant.logo_url && <img src={restaurant.logo_url} alt="" className="size-8 rounded-lg object-contain" />}
              <p className="truncate font-semibold">{restaurant.name}</p>
            </div>
            <div className="hidden flex-1 lg:block" />
            <div className="flex items-center gap-2.5 rounded-full bg-sunken py-1 pr-1.5 pl-3">
              <span className={cx('size-2 rounded-full', status.open ? 'bg-success animate-[ring_1.6s_ease-out_infinite]' : 'bg-ink-3')} />
              <span className="text-xs font-semibold whitespace-nowrap">{status.open ? 'Tienda abierta' : manualOpen ? 'Fuera de horario' : 'Tienda cerrada'}</span>
              <Switch size="sm" checked={manualOpen} onChange={toggleStore} label="Tienda abierta" />
            </div>
            <InstallButton target="panel" iconOnly variant="ghost" label="Instalar app del panel" />
            <NavLink to="/admin/cuenta" className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-sunken lg:hidden" aria-label="Mi cuenta (correo y contraseña)">
              <UserRound className="size-4" />
            </NavLink>
          </div>
        </header>

        <div className="pb-24 lg:pb-8">
          <Routes>
            <Route index element={<OrdersBoard />} />
            <Route path="menu" element={<MenuManager />} />
            <Route path="ajustes" element={<SettingsPage />} />
            <Route path="cuenta" element={<AccountPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>

        {/* Navegación inferior (móvil) */}
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold', isActive ? 'text-ink' : 'text-ink-3')}>
              {({ isActive }) => (
                <>
                  <span className={cx('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive && 'bg-sunken')}>
                    <n.icon className="size-5" />
                  </span>
                  {n.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </RestaurantContext.Provider>
  );
}

/** Usuario con sesión pero sin restaurante (ej. el registro falló a medias): lo crea aquí. */
function CreateRestaurant({ error, defaultName }) {
  const { refresh, signOut, user } = useAuth();
  const navigate = useNavigate();
  const pending = user?.metadata?.pending_restaurant;
  const [name, setName] = useState(pending?.name ?? '');
  const [admin, setAdmin] = useState(defaultName ?? user?.metadata?.full_name ?? '');
  const [wa, setWa] = useState(pending?.whatsapp ?? '');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(error ? errorMessage(error) : null);

  const submit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2 || admin.trim().length < 2 || !isValidWhatsApp(wa)) {
      setErr('Completa el nombre del restaurante, tu nombre y un WhatsApp válido.');
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      await api.auth.registerRestaurant({ name, adminName: admin, whatsapp: toWhatsAppNumber(wa) });
      await refresh();
      navigate('/admin', { replace: true });
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main data-surface="panel" className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4" noValidate>
        <h1 className="text-2xl font-semibold tracking-tight">Configura tu restaurante</h1>
        <p className="text-sm text-ink-2">Tu cuenta aún no tiene un restaurante. Complétalo para entrar a {config.appName}.</p>
        <Field label="Nombre del restaurante / sucursal">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Tu nombre">{(p) => <Input {...p} value={admin} onChange={(e) => setAdmin(e.target.value)} />}</Field>
        <Field label="WhatsApp del restaurante" hint="Con código de país, ej. 5216311234567">
          {(p) => <Input {...p} type="tel" value={wa} onChange={(e) => setWa(e.target.value)} />}
        </Field>
        {err && <p className="rounded-control bg-danger-soft px-3 py-2 text-sm text-danger">{err}</p>}
        <Button type="submit" variant="dark" size="lg" block loading={loading}>
          Crear restaurante
        </Button>
        <Button variant="ghost" block onClick={signOut}>
          Cerrar sesión
        </Button>
      </form>
    </main>
  );
}
