import { useState } from 'react';
import { KeyRound, LogOut, Mail, MailCheck, UserRound } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { errorMessage } from '../lib/api';
import { Button, Field, Input, Sheet, useDocumentTitle, useToast } from '../components/ui';
import { EMAIL_RE, PasswordInput, PasswordMeter, newPasswordError } from '../auth/password';

/** Mi cuenta: nombre, correo y contraseña del administrador. */
export default function AccountPage() {
  const { user, profile, signOut } = useAuth();
  const [sheet, setSheet] = useState(null); // 'email' | 'password' | 'name'
  const [pendingEmail, setPendingEmail] = useState(user?.newEmail ?? null);
  useDocumentTitle('Mi cuenta', '#1f2d23');
  const name = profile?.full_name || user?.metadata?.full_name || '';

  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 lg:px-6">
      <h1 className="text-xl font-semibold tracking-tight">Mi cuenta</h1>
      <p className="text-sm text-ink-2">Datos con los que entras al panel.</p>

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        <AccountRow icon={UserRound} label="Nombre" value={name || 'Sin nombre'} action="Cambiar" onClick={() => setSheet('name')} />
        <AccountRow
          icon={Mail}
          label="Correo"
          value={user?.email}
          extra={pendingEmail && pendingEmail !== user?.email ? `Pendiente de confirmar: ${pendingEmail}` : null}
          action="Cambiar"
          onClick={() => setSheet('email')}
        />
        <AccountRow icon={KeyRound} label="Contraseña" value="••••••••" action="Cambiar" onClick={() => setSheet('password')} />
      </ul>

      <Button variant="secondary" className="mt-6" onClick={signOut}>
        <LogOut className="size-4" /> Cerrar sesión
      </Button>

      <NameSheet open={sheet === 'name'} current={name} onClose={() => setSheet(null)} />
      <EmailSheet open={sheet === 'email'} current={user?.email} onClose={() => setSheet(null)} onPending={setPendingEmail} />
      <PasswordSheet open={sheet === 'password'} onClose={() => setSheet(null)} />
    </div>
  );
}

function AccountRow({ icon: Icon, label, value, extra, action, onClick }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-ink-3">{label}</p>
        <p className="truncate font-medium">{value}</p>
        {extra && <p className="mt-0.5 text-xs font-medium text-warning">{extra}</p>}
      </div>
      <Button size="sm" variant="secondary" onClick={onClick}>
        {action}
      </Button>
    </li>
  );
}

function NameSheet({ open, current, onClose }) {
  const { updateName } = useAuth();
  const toast = useToast();
  const [value, setValue] = useState(current);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (value.trim().length < 2) return setError('Escribe tu nombre.');
    setLoading(true);
    try {
      await updateName(value);
      toast('Nombre actualizado', 'success');
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Cambiar nombre">
      <form onSubmit={submit} className="space-y-4 p-5" noValidate>
        <Field label="Tu nombre" error={error}>
          {(p) => <Input {...p} autoComplete="name" value={value} onChange={(e) => (setValue(e.target.value), setError(null))} maxLength={80} />}
        </Field>
        <Button type="submit" variant="dark" size="lg" block loading={loading}>
          Guardar
        </Button>
      </form>
    </Sheet>
  );
}

function EmailSheet({ open, current, onClose, onPending }) {
  const { updateEmail } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState(null);

  const close = () => {
    setEmail('');
    setPassword('');
    setErrors({});
    setSentTo(null);
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = email.trim().toLowerCase();
    const errs = {};
    if (!EMAIL_RE.test(next)) errs.email = 'Escribe un correo válido.';
    else if (next === current?.toLowerCase()) errs.email = 'Es el mismo correo que ya tienes.';
    if (!password) errs.password = 'Escribe tu contraseña actual.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const res = await updateEmail({ currentPassword: password, newEmail: next });
      if (res.needsConfirmation) {
        setSentTo(next);
        onPending(next);
      } else {
        toast('Correo actualizado. Úsalo para iniciar sesión.', 'success');
        close();
      }
    } catch (err) {
      const msg = errorMessage(err);
      setErrors(err.code === 'WRONG_PASSWORD' ? { password: msg } : { form: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} title="Cambiar correo">
      {sentTo ? (
        <div className="space-y-3 p-5">
          <MailCheck className="size-10 text-success" />
          <p className="text-lg font-semibold">Confirma tu nuevo correo</p>
          <p className="text-sm text-ink-2">
            Te enviamos un enlace a <strong className="text-ink">{sentTo}</strong>. Ábrelo para terminar el cambio. Si tu proyecto tiene activado el cambio seguro, también llegará un
            enlace a <strong className="text-ink">{current}</strong> y debes confirmar ambos.
          </p>
          <p className="text-sm text-ink-2">Mientras tanto sigues entrando con tu correo actual.</p>
          <Button variant="dark" block onClick={close}>
            Entendido
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4 p-5" noValidate>
          <p className="text-sm text-ink-2">
            Correo actual: <strong className="text-ink">{current}</strong>
          </p>
          <Field label="Correo nuevo" error={errors.email}>
            {(p) => <Input {...p} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nuevo@correo.com" />}
          </Field>
          <Field label="Contraseña actual" hint="Por seguridad, confirma que eres tú." error={errors.password}>
            {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {errors.form && <p className="rounded-control bg-danger-soft px-3 py-2 text-sm text-danger">{errors.form}</p>}
          <Button type="submit" variant="dark" size="lg" block loading={loading}>
            Cambiar correo
          </Button>
        </form>
      )}
    </Sheet>
  );
}

/**
 * Cambiar contraseña. En modo `recovery` (llegó desde "Olvidé mi contraseña") no pide la actual.
 */
export function PasswordSheet({ open, onClose, recovery = false }) {
  const { updatePassword } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const close = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
    setErrors({});
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!recovery && !current) errs.current = 'Escribe tu contraseña actual.';
    const weak = newPasswordError(next);
    if (weak) errs.next = weak;
    else if (!recovery && next === current) errs.next = 'La nueva contraseña debe ser distinta de la actual.';
    if (confirm !== next) errs.confirm = 'Las contraseñas no coinciden.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await updatePassword(recovery ? { newPassword: next } : { currentPassword: current, newPassword: next });
      toast('Contraseña actualizada', 'success');
      close();
    } catch (err) {
      const msg = errorMessage(err);
      setErrors(err.code === 'WRONG_PASSWORD' ? { current: msg } : err.code === 'SAME_PASSWORD' || err.code === 'WEAK_PASSWORD' ? { next: msg } : { form: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={open} onClose={close} title={recovery ? 'Crea tu nueva contraseña' : 'Cambiar contraseña'}>
      <form onSubmit={submit} className="space-y-4 p-5" noValidate>
        {recovery && <p className="text-sm text-ink-2">Escribe una contraseña nueva para tu cuenta. La usarás desde ahora para entrar.</p>}
        {!recovery && (
          <Field label="Contraseña actual" error={errors.current}>
            {(p) => <PasswordInput {...p} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />}
          </Field>
        )}
        <Field label="Contraseña nueva" hint="Mínimo 8 caracteres, con letras y números." error={errors.next}>
          {(p) => <PasswordInput {...p} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}
        </Field>
        <PasswordMeter password={next} className="-mt-2" />
        <Field label="Repite la contraseña nueva" error={errors.confirm}>
          {(p) => <PasswordInput {...p} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
        {errors.form && <p className="rounded-control bg-danger-soft px-3 py-2 text-sm text-danger">{errors.form}</p>}
        <Button type="submit" variant="dark" size="lg" block loading={loading}>
          Guardar contraseña
        </Button>
      </form>
    </Sheet>
  );
}
