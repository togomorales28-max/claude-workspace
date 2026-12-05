import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { asset } from '../lib/base';
import { Bell, BellOff, BellRing, Truck, FlaskConical, MonitorSmartphone, Repeat, Trash2, Flower2, CircleCheck, Clock, Inbox, MapPin, MessageCircle, Phone, Printer, Store, X, Hourglass, CalendarDays } from 'lucide-react';
import { createPortal } from 'react-dom';
import { addDays, deliverySortKey, deliveryText, localNow, slotRange } from '../lib/delivery';
import { api, awaitingPayment, errorMessage, isTestOrder, nextStatus } from '../lib/api';
import { createTestOrder } from './testOrder';
import { money } from '../lib/money';
import { formatDateTime, formatTime, startOfToday, storeStatus, timeAgo } from '../lib/dates';
import { FULFILLMENT, PAYMENT_METHODS, PAYMENT_STATUS, isRealClabe, paymentSummary } from '../lib/payments';
import { Link } from 'react-router-dom';
import { addressText, buildStatusMessage, lineNote, openExternal, preopenWindow, waLink } from '../lib/whatsapp';
import { Badge, Button, EmptyState, Sheet, Spinner, Switch, Textarea, cx, useToast } from '../components/ui';
import { useRestaurant } from './AdminApp';
import PaymentReview from './PaymentReview';
import { notificationPermission, notificationsSupported, requestNotifications, showSystemNotification, useWakeLock, wakeLockSupported } from '../lib/pwa';
import { InstallBanner } from '../components/install';

/** Columnas del tablero ↔ estados de la base de datos. */
const COLUMNS = [
  { id: 'pending', label: 'Pendiente', statuses: ['received', 'accepted'], icon: Inbox, tone: 'warning' },
  { id: 'preparing', label: 'En preparación', statuses: ['preparing'], icon: Flower2, tone: 'info' },
  { id: 'ready', label: 'Listo / En camino', statuses: ['ready', 'on_the_way'], icon: Truck, tone: 'brand' },
  { id: 'done', label: 'Entregado', statuses: ['delivered', 'cancelled'], icon: CircleCheck, tone: 'success' },
];

const STATUS_LABEL = {
  received: 'Nuevo',
  accepted: 'Aceptado',
  preparing: 'En preparación',
  ready: 'Listo',
  on_the_way: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const NOTIFY_KEY = 'fs.admin.autoNotify';
const SOUND_KEY = 'fs.admin.sound';
const REPEAT_KEY = 'fs.admin.repeatAlarm';
const WAKE_KEY = 'fs.admin.wakeLock';
const SYSNOTIF_KEY = 'fs.admin.systemNotifications';
const flag = (key, def = true) => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? def : v === '1';
  } catch {
    return def;
  }
};
const saveFlag = (key, v) => {
  try {
    localStorage.setItem(key, v ? '1' : '0');
  } catch {
    /* sin almacenamiento */
  }
};

/** Acción principal de una tarjeta según estado, entrega y pago. */
function primaryAction(order) {
  if (['delivered', 'cancelled'].includes(order.status)) return null;
  if (order.payment_method === 'transfer' && order.payment_status !== 'approved' && ['received', 'accepted'].includes(order.status)) {
    return { kind: 'payment', label: awaitingPayment(order) ? 'Confirmar pago manualmente' : 'Aprobar pago' };
  }
  switch (order.status) {
    case 'received':
    case 'accepted':
      return { kind: 'status', to: 'preparing', label: 'Aceptar y preparar' };
    case 'preparing':
      return { kind: 'status', to: 'ready', label: order.fulfillment === 'pickup' ? 'Listo para recoger' : 'Marcar listo' };
    case 'ready':
      return order.fulfillment === 'delivery' ? { kind: 'status', to: 'on_the_way', label: 'Enviar 🚚' } : { kind: 'status', to: 'delivered', label: 'Entregado' };
    case 'on_the_way':
      return { kind: 'status', to: 'delivered', label: 'Entregado' };
    default:
      return null;
  }
}

/** Avanza paso a paso hasta `target` (la BD solo permite transiciones consecutivas). */
async function advanceTo(order, target) {
  let current = order;
  for (let guard = 0; guard < 6 && current.status !== target; guard++) {
    const next = nextStatus(current);
    if (!next) break;
    await api.updateOrderStatus(order.id, next);
    current = { ...current, status: next };
  }
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const play = (freq, at) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + 0.4);
    };
    play(880, 0);
    play(1175, 0.18);
    play(1568, 0.36);
    window.setTimeout(() => ctx.close(), 1200);
  } catch {
    /* sin audio */
  }
  navigator.vibrate?.([200, 100, 200]);
}

export default function OrdersBoard() {
  const { rid, restaurant, hours, bank } = useRestaurant();
  const storeOpen = storeStatus(restaurant, hours).open;
  const toast = useToast();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('pending');
  const [view, setView] = useState('all'); // 'today' | 'tomorrow' | 'all'
  const [printing, setPrinting] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(null);
  const [cancelFor, setCancelFor] = useState(null);
  const [, setTick] = useState(0);
  const [autoNotify, setAutoNotify] = useState(() => flag(NOTIFY_KEY));
  const [sound, setSound] = useState(() => flag(SOUND_KEY));
  const [repeatAlarm, setRepeatAlarm] = useState(() => flag(REPEAT_KEY));
  const [keepAwake, setKeepAwake] = useState(() => flag(WAKE_KEY, false));
  const [sysNotif, setSysNotif] = useState(() => flag(SYSNOTIF_KEY) && notificationPermission() === 'granted');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testBusy, setTestBusy] = useState(null); // 'create' | 'delete'
  const [testError, setTestError] = useState(null);
  const awake = useWakeLock(keepAwake);
  const known = useRef(null);
  const prefs = useRef({});
  prefs.current = { sound, sysNotif };

  const load = useCallback(async () => {
    try {
      const from = new Date(Math.min(startOfToday(restaurant.timezone).getTime(), Date.now() - 36 * 3600 * 1000));
      const list = await api.listOrders(rid, { from });
      const today = startOfToday(restaurant.timezone);
      // Activos de cualquier fecha de entrega + cerrados de hoy.
      const visible = list.filter((o) => !['delivered', 'cancelled'].includes(o.status) || new Date(o.updated_at) >= today);
      // Una transferencia sin pagar todavía no "llega": suena cuando el pago se verifica o suben comprobante.
      const actionable = visible.filter((o) => !awaitingPayment(o));
      if (known.current) {
        const fresh = actionable.filter((o) => o.status === 'received' && !known.current.has(o.id));
        if (fresh.length) {
          const paid = (o) => o.payment_method === 'transfer' && o.payment_status === 'approved';
          const title = (o) => (paid(o) ? `💰 Pago verificado · Pedido #${o.order_number}` : o.payment_method === 'transfer' ? `📎 Comprobante por revisar · #${o.order_number}` : `💐 Nuevo pedido #${o.order_number}`);
          if (prefs.current.sound) beep();
          toast(`🔔 ${title(fresh[0])} · ${fresh[0].customer_name}`, 'success');
          if (prefs.current.sysNotif) {
            for (const o of fresh.slice(0, 3)) {
              showSystemNotification(title(o), {
                body: `${o.customer_name} · ${money(o.total)} · ${deliveryText(o, { hours, timezone: restaurant.timezone })}`,
                tag: `order-${o.id}`,
                url: asset('/admin'),
              });
            }
          }
        }
      }
      known.current = new Set(actionable.map((o) => o.id));
      setOrders(visible);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [rid, restaurant.timezone, hours, toast]);

  useEffect(() => {
    load();
    const off = api.subscribeOrders(rid, () => load());
    const t = window.setInterval(() => setTick((n) => n + 1), 30_000);
    return () => {
      off();
      window.clearInterval(t);
    };
  }, [rid, load]);

  const today = localNow(restaurant.timezone).date;
  const tomorrow = addDays(today, 1);
  const inView = useCallback((o) => view === 'all' || o.delivery_date === (view === 'today' ? today : tomorrow), [view, today, tomorrow]);
  const viewCounts = useMemo(() => {
    const active = (orders ?? []).filter((o) => !['delivered', 'cancelled'].includes(o.status) && !awaitingPayment(o));
    return { today: active.filter((o) => o.delivery_date === today).length, tomorrow: active.filter((o) => o.delivery_date === tomorrow).length, all: active.length };
  }, [orders, today, tomorrow]);

  const grouped = useMemo(() => {
    const g = Object.fromEntries(COLUMNS.map((c) => [c.id, []]));
    g.awaiting = [];
    for (const o of (orders ?? []).filter(inView)) {
      if (awaitingPayment(o)) {
        g.awaiting.push(o);
        continue;
      }
      const col = COLUMNS.find((c) => c.statuses.includes(o.status));
      if (col) g[col.id].push(o);
    }
    // Por fecha y horario de entrega: lo que se entrega antes va primero.
    for (const c of COLUMNS) g[c.id].sort((a, b) => (c.id === 'done' ? b.updated_at.localeCompare(a.updated_at) : deliverySortKey(a).localeCompare(deliverySortKey(b))));
    return g;
  }, [orders, inView]);

  const pendingCount = grouped.pending?.filter((o) => o.status === 'received').length ?? 0;

  // Alarma insistente: suena cada 20 s mientras haya pedidos nuevos sin aceptar.
  useEffect(() => {
    if (!sound || !repeatAlarm || !pendingCount) return undefined;
    const t = window.setInterval(beep, 20_000);
    return () => window.clearInterval(t);
  }, [sound, repeatAlarm, pendingCount]);
  useEffect(() => {
    const base = `Panel · ${restaurant.name}`;
    document.title = pendingCount ? `(${pendingCount}) ${base}` : base;
  }, [pendingCount, restaurant.name]);

  const notify = (order, status = order.status, preopened = null) => {
    if (!order.customer_phone) return;
    openExternal(waLink(order.customer_phone, buildStatusMessage({ ...order, status }, { ...restaurant, hours }, status)), preopened);
  };

  const run = async (order, action) => {
    if (!action) return;
    const pre = autoNotify && action.kind === 'status' ? preopenWindow() : null;
    setBusy(order.id);
    try {
      if (action.kind === 'payment') {
        await api.setPaymentStatus(order.id, 'approved');
        toast(`Pago del #${order.order_number} confirmado`, 'success');
      } else {
        await advanceTo(order, action.to);
        toast(`#${order.order_number} → ${STATUS_LABEL[action.to]}`, 'success');
        if (autoNotify) notify(order, action.to, pre);
      }
      await load();
      setDetail((d) => (d?.id === order.id ? null : d));
    } catch (e) {
      pre?.close();
      toast(errorMessage(e), 'danger');
      await load();
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (order, reason) => {
    const pre = autoNotify ? preopenWindow() : null;
    setBusy(order.id);
    try {
      await api.updateOrderStatus(order.id, 'cancelled', reason || null);
      toast(`Pedido #${order.order_number} cancelado`);
      if (autoNotify) notify({ ...order, cancel_reason: reason || null }, 'cancelled', pre);
      setCancelFor(null);
      setDetail(null);
      await load();
    } catch (e) {
      pre?.close();
      toast(errorMessage(e), 'danger');
    } finally {
      setBusy(null);
    }
  };

  if (error && !orders)
    return (
      <EmptyState title="No pudimos cargar los pedidos" action={<Button onClick={load}>Reintentar</Button>}>
        {error}
      </EmptyState>
    );
  if (!orders)
    return (
      <div className="grid place-items-center py-20">
        <Spinner />
      </div>
    );

  // Los pedidos de prueba no cuentan como venta.
  const todaySales = (orders ?? []).filter((o) => o.status === 'delivered' && !isTestOrder(o)).reduce((s, o) => s + o.total, 0);
  const testCount = (orders ?? []).filter(isTestOrder).length;

  const makeTest = async () => {
    setTestBusy('create');
    setTestError(null);
    try {
      const res = await createTestOrder(restaurant, rid, { hours, bank });
      setTestOpen(false);
      setTab('pending');
      toast(`🧪 Pedido de prueba #${res.order_number ?? res.order?.order_number ?? ''} enviado. Espera la alerta…`, 'success');
    } catch (e) {
      setTestError(errorMessage(e));
      toast(errorMessage(e), 'danger');
    } finally {
      setTestBusy(null);
    }
  };

  const clearTests = async () => {
    setTestBusy('delete');
    try {
      const n = await api.deleteTestOrders(rid);
      toast(n ? `Se borraron ${n} pedidos de prueba` : 'No había pedidos de prueba', 'success');
      setTestOpen(false);
      await load();
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setTestBusy(null);
    }
  };
  const activeCount = (orders ?? []).filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;

  return (
    <div className="px-4 pt-4 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Pedidos en vivo</h1>
          <p className="text-sm text-ink-2">
            {activeCount} activos · Vendido hoy <span className="tabular font-semibold text-ink">{money(todaySales)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          {keepAwake && awake && (
            <span className="hidden items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success sm:inline-flex">
              <MonitorSmartphone className="size-3.5" /> Pantalla encendida
            </span>
          )}
          <Button variant="secondary" size="sm" onClick={() => setTestOpen(true)} aria-label="Modo de prueba">
            <FlaskConical className="size-4" />
            Probar
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAlertsOpen(true)} aria-label="Alertas y avisos">
            {sound ? <BellRing className="size-4" /> : <BellOff className="size-4 text-ink-3" />}
            Alertas
          </Button>
        </div>
      </div>

      {(restaurant.payment_methods ?? []).includes('transfer') && !isRealClabe(bank?.clabe) && !bank?.card_number && (
        <Link to="/admin/ajustes" className="mt-4 block rounded-2xl bg-danger-soft p-4 text-sm text-danger ring-1 ring-danger/30">
          <strong>⚠️ Falta tu CLABE real.</strong> Los clientes no pueden pagar por transferencia hasta que la agregues en Ajustes → Pagos. Toca aquí.
        </Link>
      )}
      <InstallBanner target="panel" tone="dark" className="mt-4" />

      <Sheet open={testOpen} onClose={() => setTestOpen(false)} title="Modo de prueba">
        <div className="space-y-4 p-5 text-sm">
          <p className="text-ink-2">
            Crea un pedido de prueba como si lo hiciera un cliente desde la tienda. Así verás si el panel lo <strong className="text-ink">detecta</strong> (sonido, vibración y
            notificación) y podrás pasarlo por todas las etapas.
          </p>
          <ol className="space-y-1.5 rounded-control bg-sunken p-3">
            <li>1. Toca <strong>Crear pedido de prueba</strong>.</li>
            <li>2. En unos segundos aparece en <strong>Pendiente</strong> con la alerta.</li>
            <li>3. Toca <strong>Aceptar y preparar</strong> → pasa a <strong>En preparación</strong>.</li>
            <li>4. Sigue con <strong>Listo</strong> y <strong>Entregado</strong>.</li>
            <li>5. El aviso de WhatsApp de cada etapa te llega a ti (el teléfono del pedido es el de la florería).</li>
          </ol>
          {(restaurant.payment_methods ?? []).includes('transfer') && (
            <p className="rounded-control bg-info-soft px-3 py-2 text-info">
              Se crea como pedido por <strong>transferencia ya verificada</strong> (simulada), para que entre directo al taller.
            </p>
          )}
          {!storeOpen && (
            <p className="rounded-control bg-warning-soft px-3 py-2 font-medium text-warning">
              La tienda está cerrada ahora para los clientes, pero tú puedes crear pedidos de prueba a cualquier hora.
            </p>
          )}
          <p className="text-xs text-ink-3">Los pedidos de prueba llevan la etiqueta 🧪 PRUEBA y no cuentan en las ventas.</p>
          <Button variant="dark" size="lg" block loading={testBusy === 'create'} disabled={testBusy === 'delete'} onClick={makeTest}>
            <FlaskConical className="size-4" /> Crear pedido de prueba
          </Button>
          {testError && (
            <p role="alert" className="rounded-control bg-danger-soft px-3 py-2 font-medium text-danger">
              {testError}
            </p>
          )}
          <Button variant="secondary" block loading={testBusy === 'delete'} disabled={testBusy === 'create'} onClick={clearTests}>
            <Trash2 className="size-4" /> Borrar pedidos de prueba{testCount ? ` (${testCount})` : ''}
          </Button>
        </div>
      </Sheet>

      <Sheet open={alertsOpen} onClose={() => setAlertsOpen(false)} title="Alertas y avisos">
        <div className="divide-y divide-line">
          <AlertRow
            icon={Bell}
            title="Sonido de pedido nuevo"
            text="Campanita y vibración cuando entra un pedido."
            checked={sound}
            onChange={(v) => {
              setSound(v);
              saveFlag(SOUND_KEY, v);
              if (v) beep();
            }}
          />
          <AlertRow
            icon={Repeat}
            title="Repetir hasta aceptar"
            text="Vuelve a sonar cada 20 s mientras haya pedidos sin aceptar."
            checked={repeatAlarm}
            disabled={!sound}
            onChange={(v) => {
              setRepeatAlarm(v);
              saveFlag(REPEAT_KEY, v);
            }}
          />
          <AlertRow
            icon={BellRing}
            title="Notificaciones del sistema"
            text={
              !notificationsSupported
                ? 'Este navegador no las permite. Instala la app (en iPhone: Agregar a inicio) para activarlas.'
                : notificationPermission() === 'denied'
                  ? 'Bloqueadas. Actívalas en los permisos del sitio en tu navegador.'
                  : 'Aviso en la barra del celular aunque estés en otra app.'
            }
            checked={sysNotif}
            disabled={!notificationsSupported || notificationPermission() === 'denied'}
            onChange={async (v) => {
              if (!v) {
                setSysNotif(false);
                saveFlag(SYSNOTIF_KEY, false);
                return;
              }
              const perm = await requestNotifications();
              const ok = perm === 'granted';
              setSysNotif(ok);
              saveFlag(SYSNOTIF_KEY, ok);
              if (ok) showSystemNotification('Notificaciones activadas ✅', { body: 'Así te avisaremos de cada pedido nuevo.', tag: 'test' });
              else toast('No se otorgó el permiso de notificaciones', 'danger');
            }}
          />
          <AlertRow
            icon={MonitorSmartphone}
            title="Pantalla siempre encendida"
            text={wakeLockSupported ? 'Evita que el celular o la tablet del taller se apague mientras ves los pedidos.' : 'No disponible en este navegador.'}
            checked={keepAwake}
            disabled={!wakeLockSupported}
            onChange={(v) => {
              setKeepAwake(v);
              saveFlag(WAKE_KEY, v);
            }}
          />
          <AlertRow
            icon={MessageCircle}
            title="Avisar al cliente por WhatsApp"
            text="Al avanzar un pedido se abre WhatsApp con el mensaje de estatus listo para enviar."
            checked={autoNotify}
            onChange={(v) => {
              setAutoNotify(v);
              saveFlag(NOTIFY_KEY, v);
            }}
          />
        </div>
      </Sheet>

      {/* Vista por fecha de entrega */}
      <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Fecha de entrega">
        <CalendarDays className="size-4 text-ink-3" />
        {[
          ['today', 'Hoy'],
          ['tomorrow', 'Mañana'],
          ['all', 'Todos'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cx('flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold', view === id ? 'bg-brand text-brand-ink' : 'bg-surface text-ink-2 ring-1 ring-line')}
          >
            {label}
            <span className={cx('tabular grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px]', view === id ? 'bg-white/25' : 'bg-sunken')}>{viewCounts[id]}</span>
          </button>
        ))}
      </div>

      {/* Pestañas (móvil) */}
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 lg:hidden" role="tablist">
        {COLUMNS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={tab === c.id}
            onClick={() => setTab(c.id)}
            className={cx('flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-semibold', tab === c.id ? 'bg-ink text-white' : 'bg-surface text-ink-2 ring-1 ring-line')}
          >
            {c.label}
            <span className={cx('tabular grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px]', tab === c.id ? 'bg-white/20' : 'bg-sunken')}>{grouped[c.id].length}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-4">
        {COLUMNS.map((c) => (
          <section key={c.id} className={cx('min-w-0 lg:block', tab === c.id ? 'block' : 'hidden')} aria-label={c.label}>
            <header className="mb-3 hidden items-center gap-2 lg:flex">
              <c.icon className="size-4 text-ink-2" />
              <h2 className="text-sm font-semibold">{c.label}</h2>
              <Badge tone={c.tone}>{grouped[c.id].length}</Badge>
            </header>
            <div className="space-y-3 lg:min-h-[60vh] lg:rounded-2xl lg:bg-sunken/60 lg:p-2">
              {c.id === 'pending' && grouped.awaiting.length > 0 && <AwaitingList orders={grouped.awaiting} onOpen={setDetail} />}
              {grouped[c.id].length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-3">{c.id === 'pending' && grouped.awaiting.length ? 'Sin pedidos pagados por atender.' : c.id === 'pending' ? 'Sin pedidos nuevos. Te avisaremos con sonido 🔔' : 'Nada por aquí.'}</p>
              ) : (
                grouped[c.id].map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    busy={busy === o.id}
                    onOpen={() => setDetail(o)}
                    onPrimary={() => run(o, primaryAction(o))}
                    onNotify={() => notify(o)}
                    restaurant={restaurant}
                    hours={hours}
                    today={today}
                  />
                ))
              )}
            </div>
          </section>
        ))}
      </div>

      <OrderDetail
        order={detail && (orders?.find((o) => o.id === detail.id) ?? detail)}
        restaurant={restaurant}
        hours={hours}
        onPrint={(o) => setPrinting(o)}
        busy={busy === detail?.id}
        onClose={() => setDetail(null)}
        onPrimary={() => {
          const o = orders?.find((x) => x.id === detail.id) ?? detail;
          run(o, primaryAction(o));
        }}
        onNotify={(status) => notify(detail, status)}
        onCancel={() => setCancelFor(detail)}
      />
      {printing && <PrintTicket order={printing} restaurant={restaurant} hours={hours} onDone={() => setPrinting(null)} />}
      <CancelSheet order={cancelFor} busy={busy === cancelFor?.id} onClose={() => setCancelFor(null)} onConfirm={(reason) => cancel(cancelFor, reason)} />
    </div>
  );
}

function OrderCard({ order, busy, onOpen, onPrimary, onNotify, restaurant, hours, today }) {
  const action = primaryAction(order);
  // Atrasado: ya pasó el horario de entrega y no se ha entregado.
  const slotEnd = order.delivery_date ? slotRange({ hours }, order.delivery_date, order.delivery_slot).split('–')[1] : null;
  const nowLocal = localNow(restaurant.timezone);
  const late =
    !['delivered', 'cancelled'].includes(order.status) &&
    !!order.delivery_date &&
    (order.delivery_date < today || (order.delivery_date === today && slotEnd && nowLocal.minutes >= Number(slotEnd.slice(0, 2)) * 60 + Number(slotEnd.slice(3, 5))));
  const isNew = order.status === 'received';
  const pay = PAYMENT_STATUS[order.payment_status];
  const items = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <article className={cx('rounded-2xl bg-surface p-3.5 ring-1 transition-shadow', isNew ? 'ring-2 ring-brand animate-[ring_1.6s_ease-out_3]' : 'ring-line', order.status === 'cancelled' && 'opacity-60')}>
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-2">
              <span className="tabular text-base font-bold">#{order.order_number}</span>
              {isNew && <Badge tone="brand">Nuevo</Badge>}
              {isTestOrder(order) && <Badge tone="info">🧪 Prueba</Badge>}
              {order.status === 'cancelled' && <Badge tone="danger">Cancelado</Badge>}
              {order.status === 'on_the_way' && <Badge tone="info">En camino</Badge>}
            </p>
            <p className="mt-0.5 truncate text-sm font-medium">{order.customer_name}</p>
          </div>
          <div className="text-right">
            <p className="tabular font-bold">{money(order.total)}</p>
            <p className={cx('flex items-center justify-end gap-1 text-xs', late ? 'font-semibold text-danger' : 'text-ink-3')}>
              <Clock className="size-3" /> pedido {timeAgo(order.created_at)}
            </p>
          </div>
        </div>
        {order.delivery_date && (
          <p className={cx('mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold', late ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-ink')}>
            <CalendarDays className="size-3.5 shrink-0" />
            {deliveryText(order, { hours, timezone: restaurant.timezone }, { today })}
            {late && ' · atrasado'}
          </p>
        )}
        {order.recipient_name && (
          <p className="mt-1.5 truncate text-xs text-ink-2">
            {order.fulfillment === 'pickup' ? 'Recoge' : 'Para'}: <span className="font-semibold text-ink">{order.recipient_name}</span>
            {order.is_surprise && ' · 🎁 sorpresa'}
            {order.card_message && ' · 💌 tarjeta'}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge>
            {order.fulfillment === 'delivery' ? <Truck className="size-3" /> : <Store className="size-3" />}
            {order.fulfillment === 'delivery' ? 'Domicilio' : 'Recoger'}
          </Badge>
          <Badge tone={pay?.tone}>
            {PAYMENT_METHODS[order.payment_method]?.short} · {pay?.label}
          </Badge>
          {order.payment?.cep_status === 'verified' && <Badge tone="success">✅ Banxico</Badge>}
          {order.payment_method === 'transfer' && order.payment_status === 'pending' && (order.payment?.proof_path || order.payment?.claimed_tracking_key) && (
            <Badge tone="warning">📎 Revisar comprobante</Badge>
          )}
        </div>
        <p className="mt-2 line-clamp-2 text-xs text-ink-2">
          {items} {items === 1 ? 'arreglo' : 'arreglos'}: {order.items.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}
        </p>
      </button>
      {order.status !== 'cancelled' && (
        <div className="mt-3 flex gap-2">
          {action && (
            <Button size="sm" variant={action.kind === 'payment' ? 'secondary' : 'dark'} className="flex-1" loading={busy} onClick={onPrimary}>
              {action.label}
            </Button>
          )}
          <Button size="sm" variant="whatsapp" className={action ? '' : 'flex-1'} onClick={onNotify} aria-label={`Notificar estatus por WhatsApp a ${order.customer_name}`}>
            <MessageCircle className="size-4" />
            {!action && 'Notificar'}
          </Button>
        </div>
      )}
    </article>
  );
}

function OrderDetail({ order, restaurant, hours, onPrint, busy, onClose, onPrimary, onNotify, onCancel }) {
  if (!order) return null;
  const action = primaryAction(order);
  const closed = ['delivered', 'cancelled'].includes(order.status);
  return (
    <Sheet
      open={!!order}
      onClose={onClose}
      title={`Pedido #${order.order_number} · ${STATUS_LABEL[order.status]}`}
      footer={
        <div className="space-y-2">
          {action && (
            <Button size="lg" variant="dark" block loading={busy} onClick={onPrimary}>
              {action.label}
            </Button>
          )}
          <div className="flex gap-2">
            <Button variant="whatsapp" className="flex-1" onClick={() => onNotify(order.status)}>
              <MessageCircle className="size-4" /> Notificar estatus
            </Button>
            <Button variant="secondary" onClick={() => onPrint(order)} aria-label="Imprimir tarjeta">
              <Printer className="size-4" /> Imprimir
            </Button>
            {!closed && (
              <Button variant="secondary" onClick={onCancel}>
                <X className="size-4" /> Cancelar
              </Button>
            )}
          </div>
          {order.payment_method === 'transfer' && order.payment_status !== 'approved' && !closed && (
            <Button variant="ghost" size="sm" block onClick={() => onNotify('payment_pending')}>
              Pedir comprobante por WhatsApp
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5 px-5 py-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">Cliente (envía)</p>
            <p className="text-base font-semibold">{order.customer_name}</p>
            <a href={`tel:${order.customer_phone}`} className="mt-0.5 inline-flex items-center gap-1.5 text-ink-2 hover:text-ink">
              <Phone className="size-3.5" /> {order.customer_phone}
            </a>
          </div>
          <p className="text-right text-xs text-ink-3">
            {formatDateTime(order.created_at, restaurant.timezone)}
            <br />
            {timeAgo(order.created_at)}
          </p>
        </div>

        {order.delivery_date && (
          <div className="rounded-xl bg-brand-soft p-3">
            <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">{order.fulfillment === 'pickup' ? 'Recoge' : 'Entregar'}</p>
            <p className="mt-0.5 flex items-center gap-2 text-base font-bold">
              <CalendarDays className="size-4" /> {deliveryText(order, { hours, timezone: restaurant.timezone })}
            </p>
          </div>
        )}

        {order.recipient_name && (
          <div className="rounded-xl bg-sunken p-3">
            <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">{order.fulfillment === 'pickup' ? 'Quien recoge' : 'Quien recibe'}</p>
            <p className="mt-0.5 font-semibold">{order.recipient_name}</p>
            {order.is_surprise ? (
              <p className="mt-1 rounded-lg bg-warning-soft px-2 py-1 text-xs font-bold text-warning">🎁 ES SORPRESA: no llamar a quien recibe · {order.recipient_phone}</p>
            ) : (
              <a href={`tel:${order.recipient_phone}`} className="mt-0.5 inline-flex items-center gap-1.5 text-ink-2 hover:text-ink">
                <Phone className="size-3.5" /> {order.recipient_phone}
              </a>
            )}
          </div>
        )}

        {order.card_message && (
          <div className="rounded-xl border-2 border-dashed border-brand/40 p-4 text-center">
            <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">💌 Mensaje para la tarjeta</p>
            <p className="mt-1.5 text-lg leading-snug font-semibold italic">“{order.card_message}”</p>
          </div>
        )}

        <div className="rounded-xl bg-sunken p-3">
          <p className="flex items-center gap-2 font-semibold">
            {FULFILLMENT[order.fulfillment].emoji} {FULFILLMENT[order.fulfillment].label}
          </p>
          {order.address && (
            <div className="mt-1.5 space-y-1 text-ink-2">
              <p>{addressText(order.address)}</p>
              {order.address.references && <p>Ref: {order.address.references}</p>}
              <a
                href={order.address.maps_url ?? `https://www.google.com/maps/search/${encodeURIComponent(`${addressText(order.address)}, ${restaurant.city ?? ''}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-info hover:underline"
              >
                <MapPin className="size-3.5" /> {order.address.maps_url ? 'Ver ubicación de entrega' : 'Buscar en Maps'}
              </a>
            </div>
          )}
        </div>

        <ul className="divide-y divide-line">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-3 py-2.5">
              <div>
                <p className="font-semibold">
                  <span className="tabular mr-1.5 inline-grid h-6 min-w-6 place-items-center rounded-md bg-ink px-1 text-xs text-white">{i.quantity}</span>
                  {i.product_name}
                </p>
                {lineNote(i) && <p className="mt-1 text-xs font-medium text-warning">{lineNote(i)}</p>}
              </div>
              <span className="tabular shrink-0">{money(i.line_total)}</span>
            </li>
          ))}
        </ul>

        {order.notes && <p className="rounded-xl bg-warning-soft p-3 text-warning">📝 {order.notes}</p>}

        <div className="space-y-1 border-t border-line pt-3">
          <div className="flex justify-between text-ink-2">
            <span>Subtotal</span>
            <span className="tabular">{money(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-ink-2">
              <span>Descuento</span>
              <span className="tabular">−{money(order.discount)}</span>
            </div>
          )}
          {order.fulfillment === 'delivery' && (
            <div className="flex justify-between text-ink-2">
              <span>Envío</span>
              <span className="tabular">{money(order.delivery_fee)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold">
            <span>Total</span>
            <span className="tabular">{money(order.total)}</span>
          </div>
          <p className="pt-1 text-ink-2">
            💳 {paymentSummary(order)} · <span className="font-semibold">{PAYMENT_STATUS[order.payment_status]?.label}</span>
          </p>
        </div>
        {order.payment_method === 'transfer' && <PaymentReview order={order} closed={closed} />}
        {order.cancel_reason && <p className="text-danger">Motivo de cancelación: {order.cancel_reason}</p>}
        <p className="text-xs text-ink-3">Actualizado a las {formatTime(order.updated_at, restaurant.timezone)}</p>
      </div>
    </Sheet>
  );
}

function CancelSheet({ order, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  useEffect(() => setReason(''), [order]);
  if (!order) return null;
  const reasons = ['Flor agotada', 'Fuera de zona de entrega', 'El cliente lo pidió', 'No se confirmó el pago', 'Horario no disponible'];
  return (
    <Sheet
      open={!!order}
      onClose={onClose}
      title={`Cancelar pedido #${order.order_number}`}
      footer={
        <Button variant="danger" size="lg" block loading={busy} onClick={() => onConfirm(reason.trim())}>
          Cancelar pedido
        </Button>
      }
    >
      <div className="space-y-3 px-5 py-4">
        <p className="text-sm text-ink-2">El motivo se incluye en el aviso por WhatsApp al cliente.</p>
        <div className="flex flex-wrap gap-2">
          {reasons.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} className={cx('h-8 rounded-full px-3 text-xs font-semibold ring-1', reason === r ? 'bg-ink text-white ring-ink' : 'ring-line-strong')}>
              {r}
            </button>
          ))}
        </div>
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo (opcional)" aria-label="Motivo de cancelación" maxLength={200} />
      </div>
    </Sheet>
  );
}

function AlertRow({ icon: Icon, title, text, checked, onChange, disabled }) {
  return (
    <div className={cx('flex items-start gap-3 px-5 py-4', disabled && 'opacity-60')}>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs leading-snug text-ink-2">{text}</p>
      </div>
      <Switch checked={checked} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}

/** Transferencias apartadas que aún no pagan: no suenan ni cuentan como pedido nuevo. */
function AwaitingList({ orders, onOpen }) {
  return (
    <div className="rounded-2xl bg-surface/70 p-3 ring-1 ring-line">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
        <Hourglass className="size-3.5" /> Esperando pago por transferencia ({orders.length})
      </p>
      <ul className="mt-2 space-y-1.5">
        {orders.map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => onOpen(o)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-sunken">
              <span className="min-w-0 truncate">
                <span className="tabular font-semibold">#{o.order_number}</span> · {o.customer_name}
              </span>
              <span className="tabular shrink-0 text-xs text-ink-3">
                {money(o.total)} · {timeAgo(o.created_at)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[11px] text-ink-3">Entran a Pendiente (y suena) cuando Banxico confirma el pago o el cliente sube su comprobante.</p>
    </div>
  );
}

/**
 * Tarjeta impresa del pedido: el mensaje para la tarjeta va en grande (para escribirlo o
 * pegarlo en el arreglo) y abajo la orden de trabajo con fecha, horario, quien recibe y dirección.
 */
function PrintTicket({ order, restaurant, hours, onDone }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const after = () => done.current();
    window.addEventListener('afterprint', after);
    const t = window.setTimeout(() => window.print(), 150);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', after);
    };
  }, [order.id]);
  return createPortal(
    <div className="print-sheet" data-testid="print-ticket">
      <section className="print-card">
        <p className="print-card-label">{restaurant.name}</p>
        <p className="print-card-message">{order.card_message ? `“${order.card_message}”` : '(Sin mensaje)'}</p>
        <p className="print-card-to">Para: {order.recipient_name}</p>
      </section>
      <section className="print-order">
        <h1>
          Pedido #{order.order_number} · {FULFILLMENT[order.fulfillment].label}
          {isTestOrder(order) ? ' · PRUEBA' : ''}
        </h1>
        <p className="print-when">
          {deliveryText(order, { hours, timezone: restaurant.timezone })}
        </p>
        <p>
          <strong>{order.fulfillment === 'pickup' ? 'Recoge' : 'Recibe'}:</strong> {order.recipient_name} · {order.recipient_phone}
          {order.is_surprise ? ' · ES SORPRESA: NO LLAMAR' : ''}
        </p>
        {order.address && (
          <p>
            <strong>Dirección:</strong> {addressText(order.address)}
            {order.address.references ? ` · Ref: ${order.address.references}` : ''}
          </p>
        )}
        <p>
          <strong>Cliente:</strong> {order.customer_name} · {order.customer_phone}
        </p>
        <ul>
          {order.items.map((i, idx) => (
            <li key={idx}>
              <strong>{i.quantity}×</strong> {i.product_name}
              {lineNote(i) ? ` — ${lineNote(i)}` : ''}
            </li>
          ))}
        </ul>
        {order.notes && <p>📝 {order.notes}</p>}
        <p>
          <strong>Total:</strong> {money(order.total)} · {paymentSummary(order)} · {PAYMENT_STATUS[order.payment_status]?.label}
        </p>
      </section>
    </div>,
    document.body,
  );
}
