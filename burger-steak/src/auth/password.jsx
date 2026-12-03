import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, cx } from '../components/ui';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function PasswordInput({ value, onChange, autoComplete, ...rest }) {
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

export function passwordStrength(pw) {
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

/** Barra de fuerza de la contraseña. */
export function PasswordMeter({ password, className }) {
  if (!password) return null;
  const score = passwordStrength(password);
  return (
    <div className={cx('flex items-center gap-2', className)} aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cx('h-1 flex-1 rounded-full', i < score ? STRENGTH_COLOR[score] : 'bg-line')} />
        ))}
      </div>
      <span className="text-xs text-ink-3">{STRENGTH[score]}</span>
    </div>
  );
}

/** Reglas comunes para una contraseña nueva. Devuelve el mensaje de error o null. */
export function newPasswordError(pw) {
  if (pw.length < 8) return 'Usa al menos 8 caracteres.';
  if (passwordStrength(pw) < 2) return 'Combina letras y números para hacerla más segura.';
  return null;
}
