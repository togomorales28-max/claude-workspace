import { createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Loader2, X } from 'lucide-react';

export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

/* ---------------------------------------------------------------- Button */

const VARIANTS = {
  primary: 'bg-brand text-brand-ink hover:brightness-110 active:brightness-95',
  dark: 'bg-ink text-white hover:bg-ink/90',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-sunken',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-danger text-white hover:brightness-110',
  whatsapp: 'bg-whatsapp text-white hover:brightness-110',
  soft: 'bg-sunken text-ink hover:bg-line',
};
const SIZES = {
  sm: 'h-8 px-3 text-sm gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-control',
  lg: 'h-12 px-5 text-base gap-2 rounded-control',
  icon: 'size-10 rounded-control',
  iconSm: 'size-8 rounded-lg',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', block, loading, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cx(
        'inline-flex shrink-0 items-center justify-center font-semibold transition-[filter,background-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
});

/* ----------------------------------------------------------------- Field */

export function Field({ label, hint, error, children, className, optional }) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
          {optional && <span className="ml-1 font-normal text-ink-3">(opcional)</span>}
        </label>
      )}
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error ? (
        <p id={`${id}-err`} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const inputBase =
  'w-full rounded-control bg-surface px-3.5 text-ink ring-1 ring-inset ring-line-strong placeholder:text-ink-3 transition-shadow focus:outline-none focus:ring-2 focus:ring-brand aria-[invalid=true]:ring-danger disabled:bg-sunken disabled:text-ink-3';

export const Input = forwardRef(function Input({ className, prefix, suffix, ...rest }, ref) {
  if (prefix || suffix) {
    return (
      <div className={cx('relative flex items-center', className)}>
        {prefix && <span className="pointer-events-none absolute left-3.5 text-ink-3">{prefix}</span>}
        <input ref={ref} className={cx(inputBase, 'h-11', prefix && (typeof prefix === 'string' && prefix.length <= 1 ? 'pl-8' : 'pl-10'), suffix && 'pr-11')} {...rest} />
        {suffix && <span className="absolute right-1.5">{suffix}</span>}
      </div>
    );
  }
  return <input ref={ref} className={cx(inputBase, 'h-11', className)} {...rest} />;
});

export const Textarea = forwardRef(function Textarea({ className, rows = 3, ...rest }, ref) {
  return <textarea ref={ref} rows={rows} className={cx(inputBase, 'resize-none py-2.5', className)} {...rest} />;
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cx(inputBase, 'h-11 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9', className)} {...rest}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238b857b' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
      {children}
    </select>
  );
});

/* ---------------------------------------------------------------- Switch */

export function Switch({ checked, onChange, label, disabled, size = 'md', tone = 'success' }) {
  const dims = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const knob = size === 'sm' ? 'size-4 data-[on=true]:translate-x-4' : 'size-5 data-[on=true]:translate-x-5';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        dims,
        checked ? (tone === 'brand' ? 'bg-brand' : 'bg-success') : 'bg-line-strong',
      )}
    >
      <span data-on={checked} className={cx('rounded-full bg-white shadow-sm transition-transform duration-200', knob)} />
    </button>
  );
}

/* ----------------------------------------------------------------- Badge */

const TONES = {
  neutral: 'bg-sunken text-ink-2',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  brand: 'bg-brand-soft text-brand',
};

export function Badge({ tone = 'neutral', dot, children, className }) {
  return (
    <span className={cx('inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold', TONES[tone], className)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Segmented */

export function Segmented({ value, onChange, options, className, size = 'md' }) {
  return (
    <div role="radiogroup" className={cx('grid gap-1 rounded-control bg-sunken p-1', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cx(
            'flex items-center justify-center gap-2 rounded-[10px] px-2 font-semibold transition-colors disabled:opacity-40',
            size === 'sm' ? 'h-8 text-xs' : 'h-10 text-sm',
            value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Sheet */

/** Hoja inferior en móvil, modal centrado en escritorio. */
export function Sheet({ open, onClose, title, children, footer, wide, labelledBy }) {
  const panelRef = useRef(null);
  // onClose en un ref: si cambia en cada render (función en línea) NO debe re-ejecutar el efecto,
  // porque el foco volvería al panel y se perderían las letras que el usuario está escribiendo.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && closeRef.current?.();
    window.addEventListener('keydown', onKey);
    // Solo al abrir: enfoca el panel si el foco no está ya dentro.
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-black/45" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : title}
        aria-labelledby={labelledBy}
        className={cx(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl outline-none animate-sheet-up sm:animate-pop sm:rounded-3xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        {title !== undefined && (
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="truncate text-base font-bold">{title}</h2>
            <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-sunken text-ink-2 hover:text-ink" aria-label="Cerrar">
              <X className="size-4" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="border-t border-line bg-surface px-5 pt-3 pb-safe">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Toasts */

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = 'neutral') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'danger' ? 5000 : 2800);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 p-3 pt-safe" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cx(
              'pointer-events-auto max-w-sm animate-pop rounded-2xl px-4 py-2.5 text-sm font-medium shadow-lg',
              t.tone === 'danger' ? 'bg-danger text-white' : t.tone === 'success' ? 'bg-success text-white' : 'bg-ink text-white',
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* ---------------------------------------------------------------- misc */

export function CopyButton({ value, label = 'Copiar', className }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    toast('Copiado al portapapeles', 'success');
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <Button size="sm" variant={copied ? 'soft' : 'secondary'} onClick={copy} className={className} aria-label={`${label}: ${value}`}>
      {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
      {copied ? 'Copiado' : label}
    </Button>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cx('size-5 animate-spin text-ink-3', className)} aria-label="Cargando" />;
}

export function FullScreenLoader({ label = 'Cargando…' }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-3 text-sm text-ink-3">
        <Spinner className="size-6" />
        {label}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-sunken text-ink-3">
          <Icon className="size-6" />
        </div>
      )}
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-xs text-sm text-ink-2">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function QtyStepper({ value, onChange, min = 1, max = 50, size = 'md' }) {
  const s = size === 'sm' ? 'size-8' : 'size-10';
  return (
    <div className="inline-flex items-center rounded-full bg-sunken p-1">
      <button type="button" className={cx(s, 'grid place-items-center rounded-full text-lg font-bold text-ink hover:bg-surface disabled:opacity-30')} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Quitar uno">
        −
      </button>
      <span className="tabular w-8 text-center text-sm font-bold" aria-live="polite">
        {value}
      </span>
      <button type="button" className={cx(s, 'grid place-items-center rounded-full text-lg font-bold text-ink hover:bg-surface disabled:opacity-30')} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Agregar uno">
        +
      </button>
    </div>
  );
}

export function useDocumentTitle(title, themeColor) {
  useEffect(() => {
    if (title) document.title = title;
    if (themeColor) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  }, [title, themeColor]);
}
