import { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { callFunction, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { Badge, Button, Confirm, Field, Input, Sheet, Skeleton } from '@/components/ui';
import { Select } from '@/components/ui/Controls';
import { useRestaurant } from './context';

interface Member { user_id: string; full_name: string; email: string; role: 'owner' | 'admin' | 'staff' }

const ROLE: Record<Member['role'], string> = { owner: 'Dueño', admin: 'Administrador', staff: 'Empleado' };
const ROLE_HELP: Record<Member['role'], string> = {
  owner: 'Todo, incluido el equipo.',
  admin: 'Menú, ajustes, cupones, pedidos y pagos.',
  staff: 'Pedidos, pagos y marcar productos agotados.',
};

export function TeamPage() {
  const { restaurant, role, isOwner, isManager } = useRestaurant();
  const { session } = useAuth();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().rpc('restaurant_members', { p_restaurant_id: restaurant.id });
    if (error) toast.error(errorMessage(error));
    setMembers((data ?? []) as Member[]);
  }, [restaurant.id]);

  useEffect(() => { void load(); }, [load]);

  const changeRole = async (m: Member, next: Member['role']) => {
    const { error } = await getSupabase().from('restaurant_users').update({ role: next }).eq('restaurant_id', restaurant.id).eq('user_id', m.user_id);
    if (error) toast.error(errorMessage(error));
    else toast.success('Rol actualizado');
    void load();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Equipo</h1>
          <p className="text-sm text-ink-3">Cada persona entra con su propio correo y contraseña.</p>
        </div>
        {isManager && <Button onClick={() => setAdding(true)}><UserPlus className="size-4" /> Agregar</Button>}
      </div>

      {!members ? <Skeleton className="mt-5 h-40" /> : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
          {members.map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-sm font-semibold">{(m.full_name || m.email)[0]?.toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{m.full_name || m.email}{m.user_id === session?.user.id && <span className="text-ink-3"> (tú)</span>}</span>
                <span className="block truncate text-sm text-ink-3">{m.email}</span>
              </span>
              {isOwner && m.user_id !== session?.user.id ? (
                <div className="flex items-center gap-2">
                  <Select value={m.role} onChange={(e) => changeRole(m, e.target.value as Member['role'])} className="h-9 w-40 text-sm" aria-label={`Rol de ${m.full_name}`}>
                    {(['owner', 'admin', 'staff'] as const).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
                  </Select>
                  <Button size="sm" variant="ghost" onClick={() => setRemoving(m)}>Quitar</Button>
                </div>
              ) : <Badge>{ROLE[m.role]}</Badge>}
            </li>
          ))}
        </ul>
      )}
      <ChangePassword />

      <ul className="mt-6 space-y-1 text-sm text-ink-2">
        {(['owner', 'admin', 'staff'] as const).map((r) => <li key={r}><span className="font-medium text-ink">{ROLE[r]}:</span> {ROLE_HELP[r]}</li>)}
      </ul>

      {adding && <AddMember canOwner={isOwner} canAdmin={isOwner || role === 'superadmin'} onClose={() => setAdding(false)} onDone={() => { setAdding(false); void load(); }} />}
      <Confirm open={!!removing} onClose={() => setRemoving(null)} title={`Quitar a ${removing?.full_name || removing?.email}`} confirmLabel="Quitar del equipo" danger
        onConfirm={async () => {
          const { error } = await getSupabase().from('restaurant_users').delete().eq('restaurant_id', restaurant.id).eq('user_id', removing!.user_id);
          if (error) toast.error(errorMessage(error));
          else toast.success('Quitado del equipo');
          void load();
        }}>
        Ya no podrá entrar al panel de {restaurant.name}. Su cuenta no se borra.
      </Confirm>
    </div>
  );
}

function AddMember({ canOwner, canAdmin, onClose, onDone }: { canOwner: boolean; canAdmin: boolean; onClose: () => void; onDone: () => void }) {
  const { restaurant } = useRestaurant();
  const { session } = useAuth();
  const [f, setF] = useState({ full_name: '', email: '', password: '', role: 'staff' as Member['role'] });
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await callFunction<{ created: boolean }>('manage-users', {
        token: session?.access_token,
        body: JSON.stringify({ action: 'add_member', restaurant_id: restaurant.id, email: f.email, full_name: f.full_name, password: f.password || undefined, role: f.role }),
      });
      toast.success(r.created ? 'Cuenta creada. Compártele su correo y contraseña.' : 'Agregado al equipo con su cuenta existente.');
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title="Agregar al equipo"
      footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={busy} disabled={!f.email || !f.full_name}>Agregar</Button></div>}>
      <div className="space-y-4 px-5 py-5">
        <Field label="Nombre">{(p) => <Input {...p} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />}</Field>
        <Field label="Correo">{(p) => <Input {...p} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
        <Field label="Contraseña inicial" hint="Solo si es una cuenta nueva. Mínimo 10 caracteres.">
          {(p) => <Input {...p} type="text" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}
        </Field>
        <Field label="Rol">
          {(p) => (
            <Select {...p} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Member['role'] })}>
              <option value="staff">Empleado</option>
              {canAdmin && <option value="admin">Administrador</option>}
              {canOwner && <option value="owner">Dueño</option>}
            </Select>
          )}
        </Field>
      </div>
    </Sheet>
  );
}

/** Cambiar la contraseña de la cuenta con la que se entró. */
function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (pw.length < 10) return void toast.error('Usa al menos 10 caracteres.');
    if (pw !== pw2) return void toast.error('Las contraseñas no coinciden.');
    setBusy(true);
    const { error } = await getSupabase().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return void toast.error(errorMessage(error));
    toast.success('Contraseña actualizada');
    setOpen(false);
    setPw('');
    setPw2('');
  };
  return (
    <>
      <section className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-panel border border-line bg-surface px-4 py-3.5">
        <div>
          <p className="font-medium">Mi contraseña</p>
          <p className="text-sm text-ink-3">Cámbiala si te la dieron provisional.</p>
        </div>
        <Button variant="secondary" onClick={() => setOpen(true)}>Cambiar mi contraseña</Button>
      </section>
      <Sheet open={open} onClose={() => setOpen(false)} title="Cambiar mi contraseña"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} loading={busy}>Guardar</Button></div>}>
        <div className="space-y-4 px-5 py-5">
          <Field label="Contraseña nueva" hint="Mínimo 10 caracteres.">{(p) => <Input {...p} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field>
          <Field label="Repítela">{(p) => <Input {...p} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />}</Field>
        </div>
      </Sheet>
    </>
  );
}
