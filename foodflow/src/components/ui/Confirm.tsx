import { useState, type ReactNode } from 'react';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Textarea } from './Field';

interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Pide un texto (p. ej. motivo) antes de confirmar. */
  reason?: { label: string; required?: boolean; placeholder?: string };
  onConfirm: (reason: string) => Promise<void> | void;
}

export function Confirm({ open, onClose, title, children, confirmLabel, danger, reason, onConfirm }: ConfirmProps) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm(text.trim());
      setText('');
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={busy} disabled={!!reason?.required && !text.trim()} onClick={run}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 px-5 py-4 text-sm text-ink-2">
        {children}
        {reason && (
          <label className="block">
            <span className="mb-1.5 block font-medium text-ink">{reason.label}</span>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300} placeholder={reason.placeholder} autoFocus />
          </label>
        )}
      </div>
    </Sheet>
  );
}
