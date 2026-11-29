import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api';
import { getSupabase } from '@/lib/supabase';
import { Button, Confirm, Input, Sheet } from '@/components/ui';
import { useRestaurant } from './context';
import type { AdminCategory } from './menuApi';

export function CategoryManager({ open, onClose, categories, onChange }: { open: boolean; onClose: () => void; categories: AdminCategory[]; onChange: () => Promise<void> }) {
  const { restaurant } = useRestaurant();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const db = getSupabase();

  const act = async (fn: () => PromiseLike<{ error: unknown }>, ok?: string) => {
    const { error } = await fn();
    if (error) toast.error(errorMessage(error));
    else if (ok) toast.success(ok);
    await onChange();
  };

  const add = async () => {
    if (!name.trim()) return;
    setBusy(true);
    await act(() => db.from('categories').insert({ restaurant_id: restaurant.id, name: name.trim(), sort_order: categories.length + 1 }), 'Categoría creada');
    setName('');
    setBusy(false);
  };

  const move = (i: number, dir: -1 | 1) => {
    const ids = categories.map((c) => c.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    void act(() => db.rpc('reorder_items', { p_table: 'categories', p_ids: ids }));
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Categorías">
        <div className="px-5 py-4">
          <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="flex gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nueva categoría" aria-label="Nombre de la nueva categoría" maxLength={60} />
            <Button type="submit" size="lg" loading={busy} disabled={!name.trim()}>Agregar</Button>
          </form>
          <ul className="mt-4 divide-y divide-line rounded-control border border-line">
            {categories.map((c, i) => (
              <li key={c.id} className="flex items-center gap-2 px-2 py-2">
                <div className="flex flex-col">
                  <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${c.name}`} className="grid size-6 place-items-center rounded text-ink-3 hover:bg-sunken disabled:opacity-25"><ArrowUp className="size-3.5" /></button>
                  <button onClick={() => move(i, 1)} disabled={i === categories.length - 1} aria-label={`Bajar ${c.name}`} className="grid size-6 place-items-center rounded text-ink-3 hover:bg-sunken disabled:opacity-25"><ArrowDown className="size-3.5" /></button>
                </div>
                <Input
                  defaultValue={c.name}
                  aria-label="Nombre de la categoría"
                  maxLength={60}
                  className="h-10"
                  onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== c.name && void act(() => db.from('categories').update({ name: e.target.value.trim() }).eq('id', c.id), 'Nombre actualizado')}
                />
                <button onClick={() => void act(() => db.from('categories').update({ is_active: !c.is_active }).eq('id', c.id), c.is_active ? 'Categoría oculta' : 'Categoría visible')}
                  className="grid size-9 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-sunken" aria-label={c.is_active ? `Ocultar ${c.name}` : `Mostrar ${c.name}`} title={c.is_active ? 'Visible' : 'Oculta'}>
                  {c.is_active ? <Eye className="size-4" /> : <EyeOff className="size-4 text-ink-3" />}
                </button>
                <button onClick={() => setDeleting(c)} className="grid size-9 shrink-0 place-items-center rounded-control text-ink-3 hover:bg-sunken hover:text-danger" aria-label={`Eliminar ${c.name}`}>
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
            {categories.length === 0 && <li className="px-4 py-4 text-sm text-ink-3">Aún no hay categorías.</li>}
          </ul>
        </div>
      </Sheet>
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} title={`Eliminar “${deleting?.name}”`} confirmLabel="Eliminar" danger
        onConfirm={() => act(() => db.from('categories').delete().eq('id', deleting!.id), 'Categoría eliminada')}>
        Sus productos no se borran: quedan en “Sin categoría”.
      </Confirm>
    </>
  );
}
