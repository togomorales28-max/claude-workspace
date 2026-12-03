import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

/**
 * Sesión del panel. Si el usuario se registró y aún no tiene restaurante (por ejemplo,
 * porque tuvo que confirmar su correo), el restaurante se crea aquí en el primer inicio.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [ctx, setCtx] = useState({ profile: null, memberships: [], loaded: false });
  const [setupError, setSetupError] = useState(null);
  // true cuando el usuario llega desde el enlace de "Olvidé mi contraseña".
  const [recovery, setRecovery] = useState(false);
  const registering = useRef(false);

  const load = useCallback(async (s) => {
    if (!s) {
      setCtx({ profile: null, memberships: [], loaded: true });
      return;
    }
    try {
      let data = await api.auth.getUserContext(s.user);
      const pending = s.user.metadata?.pending_restaurant;
      if (data.memberships.length === 0 && pending?.name && !registering.current) {
        registering.current = true;
        try {
          await api.auth.registerRestaurant({ name: pending.name, adminName: s.user.metadata.full_name ?? '', whatsapp: pending.whatsapp });
          data = await api.auth.getUserContext(s.user);
        } catch (e) {
          setSetupError(e);
        } finally {
          registering.current = false;
        }
      }
      setCtx({ ...data, loaded: true });
    } catch (e) {
      setSetupError(e);
      setCtx({ profile: null, memberships: [], loaded: true });
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api.auth.getSession().then((s) => {
      if (!alive) return;
      setSession(s);
      load(s);
    });
    const off = api.auth.onAuthChange((s, event) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession((prev) => {
        if ((prev?.user?.id ?? null) !== (s?.user?.id ?? null)) {
          setCtx((c) => ({ ...c, loaded: false }));
          window.setTimeout(() => load(s), 0);
        }
        return s;
      });
    });
    return () => {
      alive = false;
      off();
    };
  }, [load]);

  const value = useMemo(
    () => ({
      status: session === undefined || (session && !ctx.loaded) ? 'loading' : session ? 'signed-in' : 'signed-out',
      session: session ?? null,
      user: session?.user ?? null,
      profile: ctx.profile,
      memberships: ctx.memberships,
      isSuperadmin: ctx.profile?.platform_role === 'superadmin',
      setupError,
      signIn: (email, password) => api.auth.signIn(email, password),
      /** Registra usuario + restaurante e inicia sesión. */
      signUp: async (data) => {
        const res = await api.auth.signUp(data);
        if (!res.needsConfirmation) {
          const s = await api.auth.getSession();
          setSession(s);
          setCtx((c) => ({ ...c, loaded: false }));
          await load(s);
        }
        return res;
      },
      signOut: () => api.auth.signOut(),
      resetPassword: (email) => api.auth.resetPassword(email),
      recovery,
      finishRecovery: () => setRecovery(false),
      updatePassword: (data) => api.auth.updatePassword(data),
      updateEmail: (data) => api.auth.updateEmail(data),
      updateName: async (name) => {
        await api.auth.updateName(name);
        const s = await api.auth.getSession();
        setSession(s);
        await load(s);
      },
      refresh: () => load(session ?? null),
    }),
    [session, ctx, setupError, load, recovery],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return v;
}
