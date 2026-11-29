import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { RestaurantRole } from '@shared/types.ts';
import { getSupabase } from './supabase';

export interface Membership {
  restaurant_id: string;
  role: RestaurantRole;
  restaurant: { id: string; name: string; slug: string; logo_url: string | null; status: 'active' | 'suspended' };
}

export interface Profile {
  id: string;
  full_name: string;
  platform_role: 'superadmin' | null;
}

interface AuthState {
  status: 'loading' | 'signed-out' | 'signed-in';
  session: Session | null;
  profile: Profile | null;
  memberships: Membership[];
  isSuperadmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadUserData = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      setMemberships([]);
      setLoaded(true);
      return;
    }
    const db = getSupabase();
    const [p, m] = await Promise.all([
      db.from('profiles').select('id, full_name, platform_role').eq('id', s.user.id).maybeSingle(),
      db.from('restaurant_users').select('restaurant_id, role, restaurant:restaurants ( id, name, slug, logo_url, status )').eq('user_id', s.user.id),
    ]);
    setProfile((p.data as Profile | null) ?? null);
    setMemberships(((m.data ?? []) as unknown as Membership[]).sort((a, b) => a.restaurant.name.localeCompare(b.restaurant.name)));
    setLoaded(true);
  }, []);

  useEffect(() => {
    const db = getSupabase();
    db.auth.getSession().then(({ data }) => {
      setSession(data.session);
      void loadUserData(data.session);
    });
    const { data } = db.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setLoaded(false);
        // Fuera del callback para no bloquear el cliente de auth.
        window.setTimeout(() => void loadUserData(s), 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [loadUserData]);

  const value = useMemo<AuthState>(() => ({
    status: session === undefined || (session && !loaded) ? 'loading' : session ? 'signed-in' : 'signed-out',
    session: session ?? null,
    profile,
    memberships,
    isSuperadmin: profile?.platform_role === 'superadmin',
    signIn: async (email, password) => {
      const { error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    },
    signOut: async () => {
      await getSupabase().auth.signOut();
    },
    refresh: () => loadUserData(session ?? null),
  }), [session, loaded, profile, memberships, loadUserData]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth fuera de AuthProvider');
  return ctx;
}
