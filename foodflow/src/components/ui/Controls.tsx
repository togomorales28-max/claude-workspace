import type { ReactNode, SelectHTMLAttributes } from 'react';
import { forwardRef } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Switch({ checked, onChange, label, description, disabled }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={cn('flex cursor-pointer items-center justify-between gap-4', disabled && 'cursor-not-allowed opacity-50')}>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-sm text-ink-3">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors duration-150',
          checked ? 'bg-brand' : 'bg-line-strong',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-150 ease-out',
            checked && 'translate-x-4',
          )}
        />
      </button>
    </label>
  );
}

export function Stepper({ value, onChange, min = 1, max = 50, size = 'md', label = 'Cantidad' }: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  label?: string;
}) {
  const btn = size === 'sm' ? 'size-8' : 'size-10';
  return (
    <div className="inline-flex items-center rounded-full border border-line-strong bg-surface" role="group" aria-label={label}>
      <button type="button" className={cn(btn, 'grid place-items-center rounded-full text-ink active:bg-sunken disabled:opacity-30')}
        onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Quitar uno">
        <Minus className="size-4" />
      </button>
      <span className="min-w-7 text-center text-sm font-semibold tabular" aria-live="polite">{value}</span>
      <button type="button" className={cn(btn, 'grid place-items-center rounded-full text-ink active:bg-sunken disabled:opacity-30')}
        onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Agregar uno">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: ReactNode; disabled?: boolean }>;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex h-10 items-center justify-center gap-2 rounded-[calc(var(--r-control)-3px)] px-3 text-sm font-medium transition-colors duration-150',
            value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-ink-2 hover:text-ink',
            o.disabled && 'opacity-40',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      className={cn('h-11 w-full rounded-control border border-line-strong bg-surface px-3 text-ink focus:border-ink focus:outline-none', className)}
      {...rest}
    >
      {children}
    </select>
  );
});

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-full bg-sunken text-ink-3">{icon}</div>}
      <p className="font-medium text-ink">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-ink-2">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center" role="alert">
      <p className="font-medium text-ink">No pudimos cargar la información</p>
      <p className="mt-1 max-w-sm text-sm text-ink-2">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-5 h-10 rounded-control border border-line-strong px-4 text-sm font-medium text-ink hover:bg-sunken">
          Reintentar
        </button>
      )}
    </div>
  );
}
