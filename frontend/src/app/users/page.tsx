'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, UserCheck, UserX } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { UserFormModal } from '@/components/users/UserFormModal';
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  PageHeader,
  PageLoader,
  RoleBadge,
  Select,
} from '@/components/ui';
import { useDebounce } from '@/hooks/useDebounce';
import { useFetch } from '@/hooks/useFetch';
import { errorMessage, usersApi } from '@/lib/api';
import { isAdmin } from '@/lib/permissions';
import { cn, formatDate, ROLE_LABEL, USER_ROLES } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import type { User } from '@/types';

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
        active ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-slate-600 bg-slate-800 text-slate-400',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-emerald-400' : 'bg-slate-500')} />
      {active ? 'Faol' : 'Nofaol'}
    </span>
  );
}

export default function UsersPage() {
  const me = useAuth((s) => s.user);
  const [searchInput, setSearchInput] = useState('');
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const search = useDebounce(searchInput.trim());

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDeactivate, setToDeactivate] = useState<User | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useMemo(() => ({ search, role, is_active: active, ordering: '-created_at' }), [search, role, active]);
  const list = useFetch(() => usersApi.list(query), JSON.stringify(query), isAdmin(me));

  const replace = (user: User) => list.setData((prev) => prev?.map((u) => (u.id === user.id ? user : u)));

  const openForm = (id: string | null) => {
    setEditingId(id);
    setFormOpen(true);
  };

  const deactivate = async () => {
    if (!toDeactivate) return;
    setBusyId(toDeactivate.id);
    try {
      replace(await usersApi.deactivate(toDeactivate.id)); // DELETE /users/{id}/ — soft
      toast.success('Foydalanuvchi faolsizlantirildi');
      setToDeactivate(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const activate = async (user: User) => {
    setBusyId(user.id);
    try {
      replace(await usersApi.setStatus(user.id, true)); // PATCH /users/{id}/status/
      toast.success('Foydalanuvchi faollashtirildi');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const actions = (u: User) => (
    <div className="flex items-center justify-end gap-1">
      <IconButton label="Tahrirlash" onClick={() => openForm(u.id)}>
        <Pencil className="h-4 w-4" />
      </IconButton>
      {u.id !== me?.id &&
        (u.is_active ? (
          <IconButton label="Faolsizlantirish" disabled={busyId === u.id} className="hover:bg-rose-500/10 hover:text-rose-300" onClick={() => setToDeactivate(u)}>
            <UserX className="h-4 w-4" />
          </IconButton>
        ) : (
          <IconButton label="Faollashtirish" disabled={busyId === u.id} className="hover:bg-emerald-500/10 hover:text-emerald-300" onClick={() => activate(u)}>
            <UserCheck className="h-4 w-4" />
          </IconButton>
        ))}
    </div>
  );

  const users = list.data;

  return (
    <AppLayout title="Foydalanuvchilar" roles={['admin']}>
      <PageHeader
        title="Foydalanuvchilar"
        description="Xodimlarni yaratish, rol berish va faolsizlantirish"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => openForm(null)}>
            Yangi foydalanuvchi
          </Button>
        }
      />

      <div className="card mb-4 grid grid-cols-1 gap-3 p-3 sm:grid-cols-3 sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input aria-label="Qidiruv" placeholder="Ism, email yoki telefon..." className="pl-9" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
        <Select aria-label="Rol" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Barcha rollar</option>
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </Select>
        <Select aria-label="Holat" value={active} onChange={(e) => setActive(e.target.value)}>
          <option value="">Barcha holatlar</option>
          <option value="true">Faol</option>
          <option value="false">Nofaol</option>
        </Select>
      </div>

      <div className="card overflow-hidden">
        {list.error ? (
          <div className="p-4">
            <ErrorState message={list.error} onRetry={list.reload} />
          </div>
        ) : !users ? (
          <PageLoader />
        ) : users.length === 0 ? (
          <EmptyState title="Foydalanuvchi topilmadi" />
        ) : (
          <div className={list.loading ? 'opacity-60' : undefined}>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/50 text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Foydalanuvchi</th>
                    <th className="hidden px-4 py-3 font-semibold lg:table-cell">Telefon</th>
                    <th className="px-4 py-3 font-semibold">Rol</th>
                    <th className="px-4 py-3 font-semibold">Holat</th>
                    <th className="hidden px-4 py-3 font-semibold lg:table-cell">Qo‘shilgan</th>
                    <th className="px-4 py-3 text-right font-semibold">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id} className={cn('hover:bg-slate-800/30', !u.is_active && 'opacity-60')}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.full_name} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-100">
                              {u.full_name}
                              {u.id === me?.id && <span className="ml-1.5 text-xs text-blue-400">(siz)</span>}
                            </p>
                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-slate-300 lg:table-cell">{u.phone || '—'}</td>
                      <td className="px-4 py-3">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-4 py-3">
                        <ActiveBadge active={u.is_active} />
                      </td>
                      <td className="hidden px-4 py-3 text-slate-400 lg:table-cell">{formatDate(u.created_at)}</td>
                      <td className="px-4 py-3">{actions(u)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-800 md:hidden">
              {users.map((u) => (
                <li key={u.id} className={cn('flex items-center gap-3 p-4', !u.is_active && 'opacity-60')}>
                  <Avatar name={u.full_name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-100">{u.full_name}</p>
                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <RoleBadge role={u.role} />
                      <ActiveBadge active={u.is_active} />
                    </div>
                  </div>
                  {actions(u)}
                </li>
              ))}
            </ul>
            <p className="border-t border-slate-800 px-4 py-3 text-xs text-slate-400">Jami: {users.length} ta</p>
          </div>
        )}
      </div>

      <UserFormModal
        open={formOpen}
        userId={editingId}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          setFormOpen(false);
          if (editingId) replace(saved);
          else list.reload();
        }}
      />
      <ConfirmDialog
        open={!!toDeactivate}
        title="Foydalanuvchini faolsizlantirish"
        message={<>{toDeactivate?.full_name} tizimga kira olmaydi. Uning topshiriq va izohlari saqlanib qoladi.</>}
        confirmText="Faolsizlantirish"
        loading={!!toDeactivate && busyId === toDeactivate.id}
        onConfirm={deactivate}
        onClose={() => setToDeactivate(null)}
      />
    </AppLayout>
  );
}
