import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BarChart3, BellOff, BellRing, ExternalLink, LogOut, Menu as MenuIcon, MoreHorizontal, Settings, Share2, ShoppingBag, Tag, UtensilsCrossed, Users } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { env, storeUrl } from '@/lib/env';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { Sheet } from '@/components/ui';
import { useRestaurant } from './context';
import { InstallPanel } from './InstallPanel';

const NAV = [
  { to: 'pedidos', label: 'Pedidos', icon: ShoppingBag },
  { to: 'resumen', label: 'Resumen', icon: BarChart3 },
  { to: 'menu', label: 'Menú', icon: UtensilsCrossed },
  { to: 'cupones', label: 'Cupones', icon: Tag, manager: true },
  { to: 'equipo', label: 'Equipo', icon: Users },
  { to: 'ajustes', label: 'Ajustes', icon: Settings, manager: true },
  { to: 'compartir', label: 'Compartir', icon: Share2 },
] as const;

export function AdminLayout({ children }: { children: ReactNode }) {
  const { restaurant, isManager, role, unattended: unattendedCount } = useRestaurant();
  const { memberships, isSuperadmin, signOut } = useAuth();
  const [more, setMore] = useState(false);
  const { pathname } = useLocation();
  useDocumentMeta(`${restaurant.name} · Panel`, { themeColor: '#ffffff' });

  const items = NAV.filter((n) => !('manager' in n) || isManager);
  const base = `/admin/${restaurant.id}`;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      {/* Barra lateral (escritorio) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface lg:flex">
        <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
          <img src={restaurant.logo_url && env.singleRestaurant ? restaurant.logo_url : '/favicon.svg'} alt="" className="size-7 rounded-md object-contain" />
          <span className="font-semibold tracking-tight">{env.singleRestaurant ? 'Panel' : 'FoodFlow'}</span>
        </div>
        <div className="mx-3 rounded-control border border-line px-3 py-2.5">
          <p className="truncate text-sm font-semibold">{restaurant.name}</p>
          <p className="text-xs text-ink-3">{role === 'superadmin' ? 'CraftCode' : role === 'owner' ? 'Dueño' : role === 'admin' ? 'Administrador' : 'Empleado'}</p>
        </div>
        <nav className="mt-4 flex-1 space-y-0.5 px-3" aria-label="Secciones">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={`${base}/${to}`} className={({ isActive }) => cn('flex h-9 items-center gap-2.5 rounded-control px-2.5 text-sm font-medium', isActive ? 'bg-sunken text-ink' : 'text-ink-2 hover:bg-sunken/60 hover:text-ink')}>
              <Icon className="size-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-0.5 border-t border-line p-3">
          <InstallPanel variant="sidebar" />
          <a href={storeUrl(restaurant) ?? undefined} hidden={!storeUrl(restaurant)} target="_blank" rel="noreferrer" className="flex h-9 items-center gap-2.5 rounded-control px-2.5 text-sm text-ink-2 hover:bg-sunken">
            <ExternalLink className="size-4" /> Ver mi tienda
          </a>
          {!env.singleRestaurant && (memberships.length > 1 || isSuperadmin) && (
            <Link to={isSuperadmin ? '/platform' : '/admin'} className="flex h-9 items-center gap-2.5 rounded-control px-2.5 text-sm text-ink-2 hover:bg-sunken">
              <MenuIcon className="size-4" /> {isSuperadmin ? 'Panel CraftCode' : 'Cambiar restaurante'}
            </Link>
          )}
          <button onClick={signOut} className="flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-sm text-ink-2 hover:bg-sunken">
            <LogOut className="size-4" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <TopBar />
        <main className="flex-1 pb-24 lg:pb-10">{children}</main>
      </div>

      {/* Navegación inferior (celular y tablet) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Secciones">
        {items.slice(0, 3).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={`${base}/${to}`} className={({ isActive }) => cn('relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', isActive ? 'text-ink' : 'text-ink-3')}>
            <Icon className="size-5" /> {label}
            {to === 'pedidos' && unattendedCount > 0 && (
              <span className="absolute top-1.5 left-1/2 ml-2 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white tabular">{unattendedCount}</span>
            )}
          </NavLink>
        ))}
        <button onClick={() => setMore(true)} className={cn('flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium', items.slice(3).some((n) => pathname.endsWith(n.to)) ? 'text-ink' : 'text-ink-3')}>
          <MoreHorizontal className="size-5" /> Más
        </button>
      </nav>
      <Sheet open={more} onClose={() => setMore(false)} title={restaurant.name}>
        <div className="p-2">
          {items.slice(3).map(({ to, label, icon: Icon }) => (
            <Link key={to} to={`${base}/${to}`} onClick={() => setMore(false)} className="flex h-12 items-center gap-3 rounded-control px-3 text-[15px] hover:bg-sunken">
              <Icon className="size-5 text-ink-2" /> {label}
            </Link>
          ))}
          <InstallPanel variant="menu" />
          <a href={storeUrl(restaurant) ?? undefined} hidden={!storeUrl(restaurant)} target="_blank" rel="noreferrer" className="flex h-12 items-center gap-3 rounded-control px-3 text-[15px] hover:bg-sunken">
            <ExternalLink className="size-5 text-ink-2" /> Ver mi tienda
          </a>
          {!env.singleRestaurant && (memberships.length > 1 || isSuperadmin) && (
            <Link to={isSuperadmin ? '/platform' : '/admin'} className="flex h-12 items-center gap-3 rounded-control px-3 text-[15px] hover:bg-sunken">
              <MenuIcon className="size-5 text-ink-2" /> {isSuperadmin ? 'Panel CraftCode' : 'Cambiar restaurante'}
            </Link>
          )}
          <button onClick={signOut} className="flex h-12 w-full items-center gap-3 rounded-control px-3 text-[15px] hover:bg-sunken">
            <LogOut className="size-5 text-ink-2" /> Cerrar sesión
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function TopBar() {
  const { restaurant, isManager, update, sound, enableSound, disableSound, awake, unattended } = useRestaurant();
  const [busy, setBusy] = useState(false);

  const toggleAccepting = async () => {
    setBusy(true);
    try {
      await update({ accepting_orders: !restaurant.accepting_orders });
      toast.success(restaurant.accepting_orders ? 'Pedidos en línea en pausa' : 'Recibiendo pedidos');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:px-8">
      <p className="truncate font-semibold lg:hidden">{restaurant.name}</p>
      <div className="hidden lg:block">
        {unattended > 0 && (
          <span className="inline-flex h-8 items-center gap-2 rounded-full bg-signal px-3 text-sm font-semibold text-ink" role="status">
            <span className="size-2 animate-pulse rounded-full bg-ink" aria-hidden /> {unattended} {unattended === 1 ? 'pedido por aceptar' : 'pedidos por aceptar'}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={sound ? disableSound : enableSound}
          className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium', sound ? 'border-line text-ink' : 'border-warning bg-warning-soft text-warning')}
          aria-pressed={sound}
        >
          {sound ? <BellRing className="size-4" /> : <BellOff className="size-4" />}
          <span className="hidden sm:inline">{sound ? (awake ? 'Sonido activo · pantalla encendida' : 'Sonido activo') : 'Activar sonido'}</span>
        </button>
        <button
          onClick={toggleAccepting}
          disabled={!isManager || busy}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium disabled:opacity-60',
            restaurant.accepting_orders ? 'bg-ink text-white' : 'border border-line-strong text-ink-2',
          )}
          aria-pressed={restaurant.accepting_orders}
          title={isManager ? undefined : 'Solo un administrador puede pausar los pedidos'}
        >
          <span className={cn('size-2 rounded-full', restaurant.accepting_orders ? 'bg-signal' : 'bg-ink-3')} aria-hidden />
          {restaurant.accepting_orders ? 'Recibiendo' : 'En pausa'}
        </button>
      </div>
    </header>
  );
}
