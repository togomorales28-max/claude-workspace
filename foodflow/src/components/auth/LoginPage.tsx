import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api';
import { env } from '@/lib/env';
import { useAuth } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { Button, Field, Input } from '@/components/ui';

export function LoginPage({ area }: { area: string }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'reset' | 'sent'>('login');

  useDocumentMeta(`Iniciar sesión · ${area}`, { themeColor: '#f6f6f5' });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'reset') {
        const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/admin/restablecer`,
        });
        if (err) throw err;
        setMode('sent');
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm" noValidate>
        <div className="flex items-center gap-2.5">
          <img src={env.singleRestaurant ? '/icons/icon-192.png' : '/favicon.svg'} alt="" className="size-8 rounded-lg object-contain" />
          <span className="text-lg font-semibold tracking-tight">{env.appName}</span>
        </div>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">{mode === 'login' ? area : 'Recuperar contraseña'}</h1>
        <p className="mt-1 text-sm text-ink-2">
          {mode === 'login' ? (env.singleRestaurant ? 'Entra con tu correo y contraseña.' : 'Entra con el correo que te dio de alta CraftCode.') : mode === 'reset' ? 'Te enviaremos un enlace para crear una nueva contraseña.' : ''}
        </p>

        {mode === 'sent' ? (
          <div className="mt-6 rounded-control bg-success-soft p-4 text-sm text-success" role="status">
            Si existe una cuenta con {email}, te llegará un correo con el enlace. Revisa también la carpeta de spam.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <Field label="Correo">
              {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />}
            </Field>
            {mode === 'login' && (
              <Field label="Contraseña">
                {(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
              </Field>
            )}
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            <Button type="submit" size="lg" block loading={busy} disabled={!email || (mode === 'login' && !password)}>
              {mode === 'login' ? 'Entrar' : 'Enviar enlace'}
            </Button>
          </div>
        )}
        <button
          type="button"
          onClick={() => { setMode(mode === 'login' ? 'reset' : 'login'); setError(null); }}
          className="mt-4 text-sm font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
        >
          {mode === 'login' ? '¿Olvidaste tu contraseña?' : 'Volver a iniciar sesión'}
        </button>
      </form>
    </main>
  );
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 10) return void toast.error('Usa al menos 10 caracteres.');
    setBusy(true);
    const { error } = await getSupabase().auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error(errorMessage(error, 'El enlace venció. Pide uno nuevo.'));
    else {
      toast.success('Contraseña actualizada');
      window.location.assign('/admin');
    }
  };
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Nueva contraseña</h1>
        <Field label="Contraseña nueva" hint="Mínimo 10 caracteres.">
          {(p) => <Input {...p} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />}
        </Field>
        <Button type="submit" size="lg" block loading={busy}>Guardar</Button>
      </form>
    </main>
  );
}
