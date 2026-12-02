import { useEffect, useState } from 'react';
import { Eye, EyeOff, MailCheck, Store } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, errorMessage } from '../lib/api';
import { config } from '../lib/config';
import { isValidWhatsApp, toWhatsAppNumber } from '../lib/whatsapp';
import { Button, Field, Input, Segmented, useDocumentTitle } from '../components/ui';
import { InstallBanner } from '../components/install';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function PasswordInput({ value, onChange, autoComplete, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <Input
      {...rest}
      type={show ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={onChange}
      suffix={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-sunken hover:text-ink"
          aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={show}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  );
}

function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}
const STRENGTH = ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Excelente'];
const STRENGTH_COLOR = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-success', 'bg-success'];

/**
 * Acceso al panel: "Iniciar sesión" / "Crear cuenta" (registra el restaurante) / recuperar contraseña.
 */
export default function LoginPage({ area = 'Panel del restaurante' }) {
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState('login'); // login | register | reset | sent | confirm
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [attempted, setAttempted] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [country, setCountry] = useState('52');
  const [whatsapp, setWhatsapp] = useState('');

  useDocumentTitle(mode === 'register' ? `Crear cuenta · ${config.appName}` : `Iniciar sesión · ${area}`, '#111110');

  const switchMode = (m) => {
    setMode(m);
    setError(null);
    setErrors({});
    setAttempted(false);
  };

  const validateRegister = () => {
    const e = {};
    if (restaurantName.trim().length < 2) e.restaurantName = 'Escribe el nombre del restaurante o sucursal.';
    if (adminName.trim().length < 2) e.adminName = 'Escribe tu nombre.';
    const fullWa = `${country}${whatsapp.replace(/\D/g, '')}`;
    if (whatsapp.replace(/\D/g, '').length !== 10 || !isValidWhatsApp(fullWa)) e.whatsapp = 'Escribe los 10 dígitos del número de WhatsApp.';
    if (!EMAIL_RE.test(email.trim())) e.email = 'Escribe un correo válido.';
    if (password.length < 8) e.password = 'Mínimo 8 caracteres.';
    else if (passwordStrength(password) < 2) e.password = 'Combina letras y números para hacerla más segura.';
    if (password2 !== password) e.password2 = 'Las contraseñas no coinciden.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Tras el primer intento, los errores se recalculan mientras el usuario corrige.
  useEffect(() => {
    if (attempted && mode === 'register') validateRegister();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempted, mode, restaurantName, adminName, whatsapp, country, email, password, password2]);

  const submit = async (ev) => {
    ev.preventDefault();
    setError(null);
    setAttempted(true);
    if (mode === 'register' && !validateRegister()) return;
    if (mode !== 'register' && !EMAIL_RE.test(email.trim())) {
      setErrors({ email: 'Escribe un correo válido.' });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else if (mode === 'reset') {
        await resetPassword(email);
        setMode('sent');
      } else if (mode === 'register') {
        const res = await signUp({
          email,
          password,
          fullName: adminName,
          restaurantName,
          whatsapp: toWhatsAppNumber(`${country}${whatsapp.replace(/\D/g, '')}`),
        });
        if (res.needsConfirmation) setMode('confirm');
      }
    } catch (e) {
      setError(errorMessage(e));
      if (e.code === 'EMAIL_TAKEN') setMode('login');
    } finally {
      setLoading(false);
    }
  };

  const demo = api.demoLogin;

  return (
    <main data-surface="panel" className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_20%_10%,#c8102e_0%,transparent_65%)] opacity-60" />
        <div className="relative flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" className="size-10 rounded-xl" />
          <span className="text-lg font-semibold">{config.appName}</span>
        </div>
        <div className="relative max-w-md">
          <p className="text-3xl leading-tight font-semibold tracking-tight">Pedidos por WhatsApp, cocina en orden y menú siempre al día.</p>
          <ul className="mt-6 space-y-2 text-sm text-white/70">
            <li>• Tablero de pedidos en vivo</li>
            <li>• Marca platillos como agotados al instante</li>
            <li>• Abre o cierra tu tienda con un toque</li>
          </ul>
        </div>
        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} {config.appName}</p>
      </aside>

      <div className="flex min-h-dvh items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5 lg:hidden">
            <img src="/icons/icon-192.png" alt="" className="size-9 rounded-xl" />
            <span className="text-lg font-semibold tracking-tight">{config.appName}</span>
          </div>

          {mode === 'sent' || mode === 'confirm' ? (
            <div className="mt-10 animate-pop">
              <MailCheck className="size-10 text-success" />
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">Revisa tu correo</h1>
              <p className="mt-2 text-sm text-ink-2">
                {mode === 'confirm' ? (
                  <>
                    Enviamos un enlace de confirmación a <strong className="text-ink">{email}</strong>. Al confirmarlo e iniciar sesión, tu restaurante{' '}
                    <strong className="text-ink">{restaurantName}</strong> quedará listo con tus datos.
                  </>
                ) : (
                  <>
                    Si existe una cuenta con <strong className="text-ink">{email}</strong>, te llegará un enlace para crear una nueva contraseña. Revisa también spam.
                  </>
                )}
              </p>
              <Button variant="secondary" block className="mt-6" onClick={() => switchMode('login')}>
                Volver a iniciar sesión
              </Button>
            </div>
          ) : (
            <>
              <h1 className="mt-8 text-2xl font-semibold tracking-tight">
                {mode === 'login' ? area : mode === 'register' ? 'Registra tu restaurante' : 'Recuperar contraseña'}
              </h1>
              <p className="mt-1 text-sm text-ink-2">
                {mode === 'login'
                  ? 'Entra con tu correo y contraseña.'
                  : mode === 'register'
                    ? 'Crea tu cuenta y empieza a recibir pedidos por WhatsApp hoy.'
                    : 'Te enviaremos un enlace para crear una nueva contraseña.'}
              </p>

              {mode !== 'reset' && (
                <Segmented
                  className="mt-6"
                  value={mode}
                  onChange={switchMode}
                  options={[
                    { value: 'login', label: 'Iniciar sesión' },
                    { value: 'register', label: 'Crear cuenta' },
                  ]}
                />
              )}

              <form onSubmit={submit} noValidate className="mt-6 space-y-4">
                {mode === 'register' && (
                  <>
                    <Field label="Nombre del restaurante / sucursal" error={errors.restaurantName}>
                      {(p) => <Input {...p} value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} placeholder="Burger Steak Centro" maxLength={80} autoFocus prefix={<Store className="size-4" />} />}
                    </Field>
                    <Field label="Tu nombre (administrador)" error={errors.adminName}>
                      {(p) => <Input {...p} autoComplete="name" value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Juan Pérez" maxLength={80} />}
                    </Field>
                    <Field label="WhatsApp del restaurante" error={errors.whatsapp} hint="Aquí llegarán los pedidos de tu tienda en línea.">
                      {(p) => (
                        <div className="flex gap-2">
                          <select
                            aria-label="Código de país"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="h-11 shrink-0 rounded-control bg-surface px-2 ring-1 ring-line-strong ring-inset focus:ring-2 focus:ring-brand focus:outline-none"
                          >
                            <option value="52">🇲🇽 +52</option>
                            <option value="1">🇺🇸 +1</option>
                          </select>
                          <Input {...p} type="tel" inputMode="numeric" autoComplete="tel-national" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="631 123 4567" maxLength={14} />
                        </div>
                      )}
                    </Field>
                  </>
                )}

                <Field label="Correo" error={errors.email}>
                  {(p) => <Input {...p} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={mode !== 'register'} placeholder="tu@correo.com" />}
                </Field>

                {mode !== 'reset' && (
                  <Field label="Contraseña" error={errors.password}>
                    {(p) => <PasswordInput {...p} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />}
                  </Field>
                )}

                {mode === 'register' && password && (
                  <div className="-mt-2 flex items-center gap-2" aria-live="polite">
                    <div className="flex flex-1 gap-1">
                      {[0, 1, 2, 3].map((i) => (
                        <span key={i} className={`h-1 flex-1 rounded-full ${i < passwordStrength(password) ? STRENGTH_COLOR[passwordStrength(password)] : 'bg-line'}`} />
                      ))}
                    </div>
                    <span className="text-xs text-ink-3">{STRENGTH[passwordStrength(password)]}</span>
                  </div>
                )}

                {mode === 'register' && (
                  <Field label="Confirma tu contraseña" error={errors.password2}>
                    {(p) => <PasswordInput {...p} autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} />}
                  </Field>
                )}

                {error && (
                  <p className="rounded-control bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
                    {error}
                  </p>
                )}

                <Button type="submit" variant="dark" size="lg" block loading={loading} disabled={mode !== 'register' && (!email || (mode === 'login' && !password))}>
                  {mode === 'login' ? 'Entrar' : mode === 'register' ? 'Crear cuenta y entrar' : 'Enviar enlace'}
                </Button>
              </form>

              {mode !== 'register' && (
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'login' ? 'reset' : 'login')}
                  className="mt-4 text-sm font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
                >
                  {mode === 'login' ? '¿Olvidaste tu contraseña?' : 'Volver a iniciar sesión'}
                </button>
              )}

              {demo && mode === 'login' && (
                <div className="mt-8 rounded-card bg-sunken p-4 text-sm">
                  <p className="font-semibold">Modo demo (datos locales)</p>
                  <p className="mt-1 text-ink-2">
                    {demo.email} · {demo.password}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-3"
                    onClick={() => {
                      setEmail(demo.email);
                      setPassword(demo.password);
                    }}
                  >
                    Usar cuenta demo
                  </Button>
                </div>
              )}
            </>
          )}

          <InstallBanner target="panel" className="mt-8" />
        </div>
      </div>
    </main>
  );
}
