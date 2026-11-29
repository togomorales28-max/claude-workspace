import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** "bottom": hoja inferior en móvil y diálogo centrado en escritorio. "side": panel lateral. */
  variant?: 'bottom' | 'side';
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  hideHeader?: boolean;
}

/**
 * Hoja modal accesible: Esc y clic afuera cierran, el foco entra y regresa,
 * y el fondo no se desplaza mientras está abierta.
 */
export function Sheet({ open, onClose, title, variant = 'bottom', children, footer, className, hideHeader }: SheetProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => panel.current?.focus(), 10);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panel.current) {
        const items = panel.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!items.length) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className={cn('fixed inset-0 z-50 flex', variant === 'side' ? 'items-stretch justify-end' : 'items-end justify-center sm:items-center')} role="presentation">
      <div className="ff-fade absolute inset-0 bg-black/45" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col bg-surface text-ink shadow-2xl outline-none',
          variant === 'bottom'
            ? 'ff-sheet rounded-t-[24px] sm:max-w-lg sm:rounded-panel'
            : 'ff-side h-dvh max-h-dvh max-w-xl',
          className,
        )}
      >
        {!hideHeader && (
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 id={titleId} className="truncate text-base font-semibold">{title}</h2>
            <button onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-9 place-items-center rounded-full text-ink-2 hover:bg-sunken">
              <X className="size-5" />
            </button>
          </header>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <footer className="shrink-0 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </div>,
    // Dentro del contenedor del tema para heredar sus colores (--surface, --brand…).
    document.querySelector('[data-theme-root]') ?? document.body,
  );
}
