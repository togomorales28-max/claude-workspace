import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { formatMoney } from '@shared/money.ts';
import { getSupabase } from '@/lib/supabase';
import { playNewOrder, soundReady, unlockSound } from '@/lib/sound';
import { readJSON, writeJSON } from '@/lib/storage';

export interface AdminRestaurant {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  brand_color: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address_line: string | null;
  city: string | null;
  timezone: string;
  currency: string;
  status: 'active' | 'suspended';
  accepting_orders: boolean;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  delivery_fee: number;
  free_delivery_from: number | null;
  min_order_amount: number;
  prep_time_minutes: number;
  delivery_time_minutes: number;
  delivery_area_note: string | null;
  website_url: string | null;
}

export type AdminRole = 'owner' | 'admin' | 'staff' | 'superadmin';

interface Ctx {
  restaurant: AdminRestaurant;
  role: AdminRole;
  isManager: boolean;
  isOwner: boolean;
  /** Sube cada vez que cambia un pedido o pago: las páginas recargan con esto. */
  ordersVersion: number;
  bumpOrders: () => void;
  /** Pedidos en "Recibido" (sin aceptar). */
  unattended: number;
  /** La pantalla se mantiene encendida (Wake Lock activo). */
  awake: boolean;
  sound: boolean;
  enableSound: () => void;
  disableSound: () => void;
  update: (patch: Partial<AdminRestaurant>) => Promise<void>;
  reload: () => Promise<void>;
}

const C = createContext<Ctx | null>(null);

export function RestaurantProvider({ restaurant: initial, role, children }: { restaurant: AdminRestaurant; role: AdminRole; children: ReactNode }) {
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(initial);
  const [ordersVersion, setVersion] = useState(0);
  const [sound, setSound] = useState(() => readJSON('ff:sound', true) && soundReady());
  const seen = useRef(new Set<string>());

  useEffect(() => setRestaurant(initial), [initial]);

  const bumpOrders = useCallback(() => setVersion((v) => v + 1), []);

  // Tiempo real: pedidos nuevos y comprobantes recibidos.
  useEffect(() => {
    const db = getSupabase();
    const channel = db
      .channel(`restaurant-${restaurant.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurant.id}` }, (payload) => {
        const o = payload.new as { id: string; order_number: number; customer_name: string; total: number };
        if (seen.current.has(o.id)) return;
        seen.current.add(o.id);
        playNewOrder();
        toast.success(`Pedido nuevo #${o.order_number}`, {
          description: `${o.customer_name} · ${formatMoney(o.total)}`,
          duration: 12000,
          action: { label: 'Ver', onClick: () => navigate(`/admin/${restaurant.id}/pedidos?pedido=${o.id}`) },
        });
        bumpOrders();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurant.id}` }, () => bumpOrders())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'payments', filter: `restaurant_id=eq.${restaurant.id}` }, (payload) => {
        const n = payload.new as { order_id: string; proof_uploaded_at: string | null; reference: string };
        const o = payload.old as { proof_uploaded_at?: string | null };
        if (n.proof_uploaded_at && n.proof_uploaded_at !== o.proof_uploaded_at) {
          playNewOrder();
          toast.message(`Comprobante recibido · ${n.reference}`, {
            description: 'Revisa tu banca y confirma el pago.',
            duration: 10000,
            action: { label: 'Revisar', onClick: () => navigate(`/admin/${restaurant.id}/pedidos?pedido=${n.order_id}`) },
          });
        }
        bumpOrders();
      })
      // Al (re)conectar se recargan los pedidos: si la señal se cayó un momento, no se pierde ninguno.
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') bumpOrders();
      });

    // Respaldo: revisión cada 30 s y al volver a la pestaña (tabletas que se suspenden).
    const poll = window.setInterval(() => document.visibilityState === 'visible' && bumpOrders(), 30000);
    const onVisible = () => document.visibilityState === 'visible' && bumpOrders();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      void db.removeChannel(channel);
    };
  }, [restaurant.id, navigate, bumpOrders]);

  // Pedidos sin atender (estado "Recibido"): alarma repetida y contador en la pestaña.
  const [unattended, setUnattended] = useState(0);
  useEffect(() => {
    let alive = true;
    getSupabase()
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('restaurant_id', restaurant.id)
      .eq('status', 'received')
      .then(({ count }) => alive && setUnattended(count ?? 0));
    return () => { alive = false; };
  }, [restaurant.id, ordersVersion]);

  useEffect(() => {
    const base = `${restaurant.name} · Panel`;
    document.title = unattended > 0 ? `(${unattended}) ${unattended === 1 ? 'Pedido nuevo' : 'Pedidos nuevos'} · ${restaurant.name}` : base;
    if (!sound || unattended === 0) return;
    // Mientras haya pedidos sin aceptar, vuelve a sonar cada 30 s para que nadie los pase por alto.
    const id = window.setInterval(playNewOrder, 30000);
    return () => window.clearInterval(id);
  }, [unattended, sound, restaurant.name]);

  // Con el sonido activo, la pantalla no se apaga (tableta o celular en la cocina).
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!sound || !('wakeLock' in navigator)) return;
    type Sentinel = { release: () => Promise<void>; addEventListener: (t: 'release', f: () => void) => void };
    let lock: Sentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== 'visible' || cancelled) return;
      try {
        lock = await (navigator as Navigator & { wakeLock: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock.request('screen');
        setAwake(true);
        lock.addEventListener('release', () => setAwake(false));
      } catch {
        setAwake(false);
      }
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release().catch(() => {});
      setAwake(false);
    };
  }, [sound]);

  const reload = useCallback(async () => {
    const { data } = await getSupabase().from('restaurants').select('*').eq('id', restaurant.id).single();
    if (data) setRestaurant(data as AdminRestaurant);
  }, [restaurant.id]);

  const value = useMemo<Ctx>(() => ({
    restaurant,
    role,
    isManager: role !== 'staff',
    isOwner: role === 'owner' || role === 'superadmin',
    ordersVersion,
    bumpOrders,
    unattended,
    awake,
    sound,
    enableSound: () => {
      const ok = unlockSound();
      setSound(ok);
      writeJSON('ff:sound', ok);
      if (ok) playNewOrder();
      else toast.error('Este navegador no permite sonido.');
    },
    disableSound: () => {
      setSound(false);
      writeJSON('ff:sound', false);
    },
    update: async (patch) => {
      const { data, error } = await getSupabase().from('restaurants').update(patch).eq('id', restaurant.id).select('*').single();
      if (error) throw error;
      setRestaurant(data as AdminRestaurant);
    },
    reload,
  }), [restaurant, role, ordersVersion, bumpOrders, unattended, awake, sound, reload]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useRestaurant(): Ctx {
  const ctx = useContext(C);
  if (!ctx) throw new Error('useRestaurant fuera de RestaurantProvider');
  return ctx;
}
