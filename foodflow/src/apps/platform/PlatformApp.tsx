import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { BarChart3, CreditCard, ExternalLink, LogOut, Plus, Store, Users } from 'lucide-react';
import { toast } from 'sonner';
import { formatMoney, centsToInput, parseMoney } from '@shared/money.ts';
import { slugify, isValidSlug } from '@shared/slug.ts';
import { cn } from '@/lib/cn';
import { callFunction, errorMessage } from '@/lib/api';
import { AuthProvider, useAuth } from '@/lib/auth';
import { isSupabaseConfigured, restaurantUrl } from '@/lib/env';
import { formatDate, startOfDayInTz } from '@/lib/dates';
import { getSupabase } from '@/lib/supabase';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { BuildStatus } from '@/components/BuildStatus';
import { LoginPage } from '@/components/auth/LoginPage';
import { Badge, Button, Field, Input, Sheet, Skeleton, Spinner, Textarea } from '@/components/ui';
import { ErrorState, Segmented, Select, Switch } from '@/components/ui/Controls';

const TZ = 'America/Mexico_City';

export function PlatformApp() {
  if (!isSupabaseConfigured) return <BuildStatus area="Panel CraftCode" phase="Configuración" />;
  return (
    <div data-theme-root className="theme-admin min-h-dvh bg-canvas text-ink">
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </div>
  );
}

function Gate() {
  const auth = useAuth();
  useDocumentMeta('CraftCode · FoodFlow');
  if (auth.status === 'loading') return <div className="grid min-h-dvh place-items-center text-ink-3"><Spinner className="size-6" /></div>;
  if (auth.status === 'signed-out') return <LoginPage area="Panel CraftCode" />;
  if (!auth.isSuperadmin) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <h1 className="text-lg font-semibold">Esta sección es solo para CraftCode</h1>
          <p className="mt-1 text-sm text-ink-2">Tu cuenta no tiene permisos de superadministrador.</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link to="/admin" className="inline-flex h-10 items-center rounded-control border border-line-strong px-4 text-sm font-medium">Ir a mi restaurante</Link>
            <Button variant="ghost" onClick={auth.signOut}>Cerrar sesión</Button>
          </div>
        </div>
      </main>
    );
  }
  return (
    <Shell>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="restaurantes" element={<RestaurantsPage />} />
        <Route path="planes" element={<PlansPage />} />
        <Route path="usuarios" element={<UsersPage />} />
        <Route path="*" element={<Navigate to="/platform" replace />} />
      </Routes>
    </Shell>
  );
}

const NAV = [
  { to: '/platform', label: 'Resumen', icon: BarChart3, end: true },
  { to: '/platform/restaurantes', label: 'Restaurantes', icon: Store },
  { to: '/platform/planes', label: 'Planes', icon: CreditCard },
  { to: '/platform/usuarios', label: 'Usuarios', icon: Users },
];

function Shell({ children }: { children: ReactNode }) {
  const { signOut, profile } = useAuth();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="sticky top-0 z-20 flex flex-col bg-ink text-white lg:h-dvh">
        <div className="flex items-center justify-between gap-2.5 px-5 py-4 lg:block">
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="size-7 rounded-md ring-1 ring-white/20" />
            <span className="font-semibold tracking-tight">CraftCode</span>
          </div>
          <p className="hidden text-xs text-white/50 lg:mt-1 lg:block">FoodFlow · plataforma</p>
          <button onClick={signOut} className="text-sm text-white/70 lg:hidden">Salir</button>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-2 lg:flex-1 lg:flex-col lg:overflow-visible" aria-label="Secciones">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex h-9 shrink-0 items-center gap-2.5 rounded-control px-3 text-sm font-medium', isActive ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/8 hover:text-white')}>
              <Icon className="size-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-white/10 p-3 lg:block">
          <p className="truncate px-2 text-xs text-white/50">{profile?.full_name}</p>
          <button onClick={signOut} className="mt-1 flex h-9 w-full items-center gap-2.5 rounded-control px-2 text-sm text-white/70 hover:bg-white/8"><LogOut className="size-4" /> Cerrar sesión</button>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 lg:px-10">{children}</main>
    </div>
  );
}

// ─── Resumen ────────────────────────────────────────────────────────────

interface PlatformStats {
  restaurants_active: number;
  restaurants_suspended: number;
  orders: number;
  sales: number;
  by_restaurant: Array<{ id: string; name: string; slug: string; status: string; plan_id: string | null; subscription_status: string | null; orders: number; sales: number; last_order_at: string | null }>;
}

function Overview() {
  const [range, setRange] = useState<'7' | '30' | '90'>('30');
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { plans } = usePlans();

  const load = useCallback(async () => {
    const { data, error: err } = await getSupabase().rpc('platform_stats', {
      p_from: startOfDayInTz(TZ, Number(range) - 1).toISOString(), p_to: new Date(Date.now() + 60000).toISOString(),
    });
    if (err) setError(errorMessage(err));
    else { setStats(data as PlatformStats); setError(null); }
  }, [range]);
  useEffect(() => { setStats(null); void load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Resumen de la plataforma</h1>
        <div className="sm:w-72"><Segmented label="Periodo" value={range} onChange={setRange} options={[{ value: '7', label: '7 días' }, { value: '30', label: '30 días' }, { value: '90', label: '90 días' }]} /></div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Restaurantes activos', stats?.restaurants_active],
          ['Suspendidos', stats?.restaurants_suspended],
          [`Pedidos (${range} días)`, stats?.orders],
          ['Ventas cobradas', stats && formatMoney(stats.sales)],
        ].map(([l, v]) => (
          <div key={String(l)} className="rounded-panel border border-line bg-surface p-4">
            <p className="text-xs font-medium text-ink-3">{l}</p>
            {v === undefined || v === null ? <Skeleton className="mt-2 h-7 w-16" /> : <p className="mt-1 text-2xl font-semibold tabular">{v}</p>}
          </div>
        ))}
      </div>
      <section className="mt-6 overflow-x-auto rounded-panel border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line text-left text-xs text-ink-3">
            <tr><th className="px-4 py-2.5 font-medium">Restaurante</th><th className="px-4 font-medium">Plan</th><th className="px-4 text-right font-medium">Pedidos</th><th className="px-4 text-right font-medium">Ventas</th><th className="px-4 font-medium">Último pedido</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {!stats ? <tr><td colSpan={5} className="p-4"><Skeleton className="h-24" /></td></tr> : stats.by_restaurant.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3"><Link to={`/admin/${r.id}/resumen`} className="font-medium hover:underline">{r.name}</Link>{r.status === 'suspended' && <Badge tone="danger" className="ml-2">Suspendido</Badge>}</td>
                <td className="px-4 text-ink-2">{plans.find((p) => p.id === r.plan_id)?.name ?? r.plan_id ?? '—'}{r.subscription_status && <span className="text-ink-3"> · {SUB_LABEL[r.subscription_status] ?? r.subscription_status}</span>}</td>
                <td className="px-4 text-right tabular">{r.orders}</td>
                <td className="px-4 text-right tabular">{formatMoney(r.sales)}</td>
                <td className="px-4 text-ink-2">{r.last_order_at ? formatDate(r.last_order_at, TZ) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

const SUB_LABEL: Record<string, string> = { trialing: 'Prueba', active: 'Activa', past_due: 'Pago vencido', cancelled: 'Cancelada' };

// ─── Restaurantes ───────────────────────────────────────────────────────

interface RestaurantRow {
  id: string; name: string; slug: string; status: 'active' | 'suspended'; created_at: string;
  subscriptions: { id: string; plan_id: string; status: string; current_period_end: string | null; notes: string | null } | Array<{ id: string; plan_id: string; status: string; current_period_end: string | null; notes: string | null }> | null;
}
interface Plan { id: string; name: string; description: string | null; price_monthly: number; max_products: number | null; max_staff: number | null; max_orders_per_month: number | null; is_active: boolean; sort_order: number }

function usePlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const load = useCallback(async () => {
    const { data } = await getSupabase().from('plans').select('*').order('sort_order');
    setPlans((data ?? []) as Plan[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  return { plans, reload: load };
}

function RestaurantsPage() {
  const [rows, setRows] = useState<RestaurantRow[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<RestaurantRow | null>(null);
  const [q, setQ] = useState('');
  const { plans } = usePlans();

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from('restaurants').select('id, name, slug, status, created_at, subscriptions ( id, plan_id, status, current_period_end, notes )').order('name');
    if (error) toast.error(errorMessage(error));
    setRows((data ?? []) as RestaurantRow[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => (rows ?? []).filter((r) => !q || `${r.name} ${r.slug}`.toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const sub = (r: RestaurantRow) => (Array.isArray(r.subscriptions) ? r.subscriptions[0] : r.subscriptions) ?? null;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Restaurantes</h1>
        <div className="flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-10 sm:w-56" aria-label="Buscar restaurante" />
          <Button onClick={() => setCreating(true)}><Plus className="size-4" /> Registrar</Button>
        </div>
      </div>
      <ul className="mt-5 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
        {!rows && <li className="p-4"><Skeleton className="h-24" /></li>}
        {filtered.map((r) => {
          const s = sub(r);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(r)}>
                <span className="flex items-center gap-2 font-medium">{r.name} {r.status === 'suspended' && <Badge tone="danger">Suspendido</Badge>}</span>
                <span className="block font-mono text-xs text-ink-3">/r/{r.slug}</span>
              </button>
              <span className="text-sm text-ink-2">{s ? `${plans.find((p) => p.id === s.plan_id)?.name ?? s.plan_id} · ${SUB_LABEL[s.status] ?? s.status}` : 'Sin plan'}</span>
              <Link to={`/admin/${r.id}/pedidos`} className="inline-flex h-9 items-center gap-1.5 rounded-control border border-line-strong px-3 text-sm font-medium">Abrir panel</Link>
              <a href={`/r/${r.slug}`} target="_blank" rel="noreferrer" className="grid size-9 place-items-center rounded-control text-ink-2 hover:bg-sunken" aria-label={`Ver tienda de ${r.name}`}><ExternalLink className="size-4" /></a>
            </li>
          );
        })}
      </ul>
      {creating && <CreateRestaurant plans={plans} onClose={() => setCreating(false)} onDone={() => { setCreating(false); void load(); }} />}
      {editing && <EditRestaurant row={editing} sub={sub(editing)} plans={plans} onClose={() => setEditing(null)} onDone={() => { setEditing(null); void load(); }} />}
    </>
  );
}

function CreateRestaurant({ plans, onClose, onDone }: { plans: Plan[]; onClose: () => void; onDone: () => void }) {
  const { session } = useAuth();
  const [f, setF] = useState({ name: '', slug: '', plan_id: plans[0]?.id ?? '', owner_name: '', owner_email: '', owner_password: '' });
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const slug = slugTouched ? f.slug : slugify(f.name);

  const submit = async () => {
    if (!isValidSlug(slug)) return void toast.error('La URL solo lleva minúsculas, números y guiones.');
    setBusy(true);
    try {
      const r = await callFunction<{ restaurant_id: string; owner_created: boolean }>('manage-users', {
        token: session?.access_token,
        body: JSON.stringify({ action: 'create_restaurant', name: f.name, slug, plan_id: f.plan_id || plans[0]?.id, owner: { email: f.owner_email, full_name: f.owner_name, password: f.owner_password || undefined } }),
      });
      toast.success(r.owner_created ? 'Restaurante creado. Comparte al dueño su correo y contraseña.' : 'Restaurante creado y asignado a la cuenta existente.');
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} variant="side" title="Registrar restaurante"
      footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={busy} disabled={!f.name || !f.owner_email || !f.owner_name}>Crear</Button></div>}>
      <div className="space-y-4 px-5 py-5">
        <Field label="Nombre del restaurante">{(p) => <Input {...p} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
        <Field label="URL" hint={restaurantUrl(slug || 'mi-restaurante')}>
          {(p) => <Input {...p} value={slug} onChange={(e) => { setSlugTouched(true); setF({ ...f, slug: slugify(e.target.value) }); }} className="font-mono" />}
        </Field>
        <Field label="Plan">{(p) => <Select {...p} value={f.plan_id} onChange={(e) => setF({ ...f, plan_id: e.target.value })}>{plans.map((pl) => <option key={pl.id} value={pl.id}>{pl.name} · {formatMoney(pl.price_monthly)}/mes</option>)}</Select>}</Field>
        <h3 className="pt-2 font-semibold">Dueño</h3>
        <Field label="Nombre">{(p) => <Input {...p} value={f.owner_name} onChange={(e) => setF({ ...f, owner_name: e.target.value })} />}</Field>
        <Field label="Correo">{(p) => <Input {...p} type="email" value={f.owner_email} onChange={(e) => setF({ ...f, owner_email: e.target.value })} />}</Field>
        <Field label="Contraseña inicial" hint="Si el correo ya tiene cuenta, se deja la suya. Mínimo 10 caracteres.">{(p) => <Input {...p} value={f.owner_password} onChange={(e) => setF({ ...f, owner_password: e.target.value })} autoComplete="new-password" />}</Field>
      </div>
    </Sheet>
  );
}

function EditRestaurant({ row, sub, plans, onClose, onDone }: { row: RestaurantRow; sub: { id: string; plan_id: string; status: string; current_period_end: string | null; notes: string | null } | null; plans: Plan[]; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ name: row.name, slug: row.slug, active: row.status === 'active', plan_id: sub?.plan_id ?? plans[0]?.id ?? '', sub_status: sub?.status ?? 'trialing', period_end: sub?.current_period_end ?? '', notes: sub?.notes ?? '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!isValidSlug(f.slug)) return void toast.error('URL inválida.');
    setBusy(true);
    const db = getSupabase();
    const r1 = await db.from('restaurants').update({ name: f.name.trim(), slug: f.slug, status: f.active ? 'active' : 'suspended' }).eq('id', row.id);
    const subRow = { restaurant_id: row.id, plan_id: f.plan_id, status: f.sub_status, current_period_end: f.period_end || null, notes: f.notes.trim() || null };
    const r2 = sub ? await db.from('subscriptions').update(subRow).eq('id', sub.id) : await db.from('subscriptions').insert(subRow);
    setBusy(false);
    const err = r1.error ?? r2.error;
    if (err) return void toast.error(err.code === '23505' ? 'Esa URL ya la usa otro restaurante.' : errorMessage(err));
    toast.success('Restaurante actualizado');
    onDone();
  };
  return (
    <Sheet open onClose={onClose} variant="side" title={row.name}
      footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={busy}>Guardar</Button></div>}>
      <div className="space-y-4 px-5 py-5">
        <Field label="Nombre">{(p) => <Input {...p} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
        <Field label="URL" hint="Cambiarla rompe los QR ya impresos.">{(p) => <Input {...p} value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} className="font-mono" />}</Field>
        <div className="rounded-control border border-line p-4">
          <Switch label="Restaurante activo" description="Suspendido: su tienda deja de mostrarse y no recibe pedidos." checked={f.active} onChange={(v) => setF({ ...f, active: v })} />
        </div>
        <h3 className="pt-2 font-semibold">Suscripción</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plan">{(p) => <Select {...p} value={f.plan_id} onChange={(e) => setF({ ...f, plan_id: e.target.value })}>{plans.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}</Select>}</Field>
          <Field label="Estado">{(p) => <Select {...p} value={f.sub_status} onChange={(e) => setF({ ...f, sub_status: e.target.value })}>{Object.entries(SUB_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
        </div>
        <Field label="Pagado hasta">{(p) => <Input {...p} type="date" value={f.period_end} onChange={(e) => setF({ ...f, period_end: e.target.value })} />}</Field>
        <Field label="Notas internas">{(p) => <Textarea {...p} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} rows={3} className="min-h-0" />}</Field>
      </div>
    </Sheet>
  );
}

// ─── Planes ─────────────────────────────────────────────────────────────

function PlansPage() {
  const { plans, reload } = usePlans();
  const [editing, setEditing] = useState<Plan | 'new' | null>(null);
  const lim = (v: number | null) => (v === null ? 'Ilimitado' : v.toLocaleString('es-MX'));
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Planes y límites</h1>
        <Button onClick={() => setEditing('new')}><Plus className="size-4" /> Plan</Button>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {plans.map((p) => (
          <button key={p.id} onClick={() => setEditing(p)} className="rounded-panel border border-line bg-surface p-5 text-left hover:border-line-strong">
            <div className="flex items-center justify-between"><h2 className="font-semibold">{p.name}</h2>{!p.is_active && <Badge>Inactivo</Badge>}</div>
            <p className="mt-1 text-2xl font-semibold tabular">{formatMoney(p.price_monthly)}<span className="text-sm font-normal text-ink-3"> /mes</span></p>
            {p.description && <p className="mt-1 text-sm text-ink-2">{p.description}</p>}
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-ink-3">Productos</dt><dd>{lim(p.max_products)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-3">Usuarios</dt><dd>{lim(p.max_staff)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-3">Pedidos al mes</dt><dd>{lim(p.max_orders_per_month)}</dd></div>
            </dl>
          </button>
        ))}
      </div>
      {editing && <PlanEditor plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); void reload(); }} />}
    </>
  );
}

function PlanEditor({ plan, onClose, onDone }: { plan: Plan | null; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({
    id: plan?.id ?? '', name: plan?.name ?? '', description: plan?.description ?? '', price: plan ? centsToInput(plan.price_monthly) : '',
    max_products: plan?.max_products?.toString() ?? '', max_staff: plan?.max_staff?.toString() ?? '', max_orders: plan?.max_orders_per_month?.toString() ?? '',
    is_active: plan?.is_active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const num = (v: string) => (v.trim() ? Math.max(1, Math.round(Number(v))) : null);
  const save = async () => {
    const price = parseMoney(f.price || '0');
    const id = plan?.id ?? slugify(f.id || f.name).replace(/-/g, '_');
    if (!f.name.trim() || price === null || !/^[a-z0-9_-]{2,32}$/.test(id)) return void toast.error('Revisa el nombre y el precio.');
    setBusy(true);
    const row = { id, name: f.name.trim(), description: f.description.trim() || null, price_monthly: price, max_products: num(f.max_products), max_staff: num(f.max_staff), max_orders_per_month: num(f.max_orders), is_active: f.is_active };
    const db = getSupabase();
    const { error } = plan ? await db.from('plans').update(row).eq('id', plan.id) : await db.from('plans').insert({ ...row, sort_order: 99 });
    setBusy(false);
    if (error) return void toast.error(errorMessage(error));
    toast.success('Plan guardado');
    onDone();
  };
  return (
    <Sheet open onClose={onClose} title={plan ? `Plan ${plan.name}` : 'Nuevo plan'}
      footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={busy}>Guardar</Button></div>}>
      <div className="space-y-4 px-5 py-5">
        <Field label="Nombre">{(p) => <Input {...p} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
        <Field label="Descripción">{(p) => <Input {...p} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />}</Field>
        <Field label="Precio mensual">{(p) => <Input {...p} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} inputMode="decimal" />}</Field>
        <p className="text-sm text-ink-3">Deja vacío para ilimitado.</p>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Productos">{(p) => <Input {...p} value={f.max_products} onChange={(e) => setF({ ...f, max_products: e.target.value })} inputMode="numeric" />}</Field>
          <Field label="Usuarios">{(p) => <Input {...p} value={f.max_staff} onChange={(e) => setF({ ...f, max_staff: e.target.value })} inputMode="numeric" />}</Field>
          <Field label="Pedidos/mes">{(p) => <Input {...p} value={f.max_orders} onChange={(e) => setF({ ...f, max_orders: e.target.value })} inputMode="numeric" />}</Field>
        </div>
        <Switch label="Disponible para nuevos restaurantes" checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} />
      </div>
    </Sheet>
  );
}

// ─── Usuarios ───────────────────────────────────────────────────────────

interface PlatformUser { user_id: string; full_name: string; email: string; platform_role: string | null; last_sign_in_at: string | null; memberships: Array<{ restaurant: string; role: string }> }

function UsersPage() {
  const { session } = useAuth();
  const [users, setUsers] = useState<PlatformUser[] | null>(null);
  const [resetting, setResetting] = useState<PlatformUser | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSupabase().rpc('platform_users').then(({ data, error }) => {
      if (error) toast.error(errorMessage(error));
      setUsers((data ?? []) as PlatformUser[]);
    });
  }, []);

  const reset = async () => {
    setBusy(true);
    try {
      await callFunction('manage-users', { token: session?.access_token, body: JSON.stringify({ action: 'set_password', user_id: resetting!.user_id, password }) });
      toast.success('Contraseña actualizada');
      setResetting(null);
      setPassword('');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Usuarios</h1>
      <p className="text-sm text-ink-3">Los empleados los agrega cada dueño desde su panel (Equipo).</p>
      <ul className="mt-5 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
        {!users && <li className="p-4"><Skeleton className="h-24" /></li>}
        {users?.map((u) => (
          <li key={u.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-medium">{u.full_name || u.email}{u.platform_role && <Badge tone="brand">CraftCode</Badge>}</span>
              <span className="block truncate text-sm text-ink-3">{u.email}</span>
              <span className="block text-xs text-ink-3">{u.memberships.map((m) => `${m.restaurant} (${m.role === 'owner' ? 'dueño' : m.role === 'admin' ? 'admin' : 'empleado'})`).join(' · ') || 'Sin restaurante'}</span>
            </span>
            <span className="text-xs text-ink-3">{u.last_sign_in_at ? `Último acceso ${formatDate(u.last_sign_in_at, TZ)}` : 'Nunca ha entrado'}</span>
            <Button size="sm" variant="secondary" onClick={() => setResetting(u)}>Contraseña</Button>
          </li>
        ))}
      </ul>
      <Sheet open={!!resetting} onClose={() => setResetting(null)} title={`Nueva contraseña · ${resetting?.email}`}
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setResetting(null)}>Cancelar</Button><Button onClick={reset} loading={busy} disabled={password.length < 10}>Guardar</Button></div>}>
        <div className="px-5 py-5"><Field label="Contraseña" hint="Mínimo 10 caracteres. Compártela por un medio seguro.">{(p) => <Input {...p} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />}</Field></div>
      </Sheet>
    </>
  );
}
