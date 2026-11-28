'use client';

import { useCallback, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ClientDetailModal } from '@/components/clients/ClientDetailModal';
import { ClientFormModal } from '@/components/clients/ClientFormModal';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  PageHeader,
  PageLoader,
  Pagination,
  Select,
} from '@/components/ui';
import { useDebounce } from '@/hooks/useDebounce';
import { useFetch } from '@/hooks/useFetch';
import { clientsApi, errorMessage, usersApi } from '@/lib/api';
import { canCreateClient, canEditClient, isAdmin } from '@/lib/permissions';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import type { Client } from '@/types';

const ORDERINGS = [
  { value: '-created_at', label: 'Avval yangilari' },
  { value: 'created_at', label: 'Avval eskilari' },
  { value: 'full_name', label: 'Ism (A–Z)' },
  { value: '-full_name', label: 'Ism (Z–A)' },
  { value: 'company_name', label: 'Kompaniya (A–Z)' },
];

const INITIAL = { search: '', has_company: '', created_by: '', ordering: '-created_at' };

export default function ClientsPage() {
  const user = useAuth((s) => s.user);
  const admin = isAdmin(user);
  const [filters, setFilters] = useState(INITIAL);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const search = useDebounce(filters.search.trim());

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Client | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const query = useMemo(
    () => ({ search, has_company: filters.has_company, created_by: filters.created_by, ordering: filters.ordering, page, limit }),
    [search, filters.has_company, filters.created_by, filters.ordering, page, limit],
  );
  const list = useFetch(() => clientsApi.list(query), JSON.stringify(query));
  const owners = useFetch(() => usersApi.list({ ordering: 'first_name' }), 'owners', admin);
  const ownerOptions = (owners.data ?? []).filter((u) => u.role !== 'employee');

  const setFilter = useCallback((key: keyof typeof INITIAL, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);

  const openForm = (client: Client | null) => {
    setEditing(client);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      const res = await clientsApi.remove(deleting.id);
      toast.success(res.message);
      setDeleting(null);
      if (list.data?.items.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const dirty = JSON.stringify(filters) !== JSON.stringify(INITIAL);
  const data = list.data;

  const actions = (c: Client) => (
    <div className="flex items-center justify-end gap-1">
      <IconButton label="Ko‘rish" onClick={() => setViewId(c.id)}>
        <Eye className="h-4 w-4" />
      </IconButton>
      {canEditClient(user, c) && (
        <>
          <IconButton label="Tahrirlash" onClick={() => openForm(c)}>
            <Pencil className="h-4 w-4" />
          </IconButton>
          <IconButton label="O‘chirish" className="hover:bg-rose-500/10 hover:text-rose-300" onClick={() => setDeleting(c)}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </>
      )}
    </div>
  );

  return (
    <AppLayout title="Mijozlar">
      <PageHeader
        title="Mijozlar"
        description={admin ? 'Barcha mijozlar bazasi' : canCreateClient(user) ? 'Siz qo‘shgan mijozlar' : 'Sizning topshiriqlaringizga bog‘liq mijozlar'}
        actions={
          canCreateClient(user) && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => openForm(null)}>
              Yangi mijoz
            </Button>
          )
        }
      />

      <div className="card mb-4 grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            aria-label="Qidiruv"
            placeholder="Ism, telefon, email, kompaniya..."
            className="pl-9"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>
        <Select aria-label="Kompaniya filtri" value={filters.has_company} onChange={(e) => setFilter('has_company', e.target.value)}>
          <option value="">Barcha mijozlar</option>
          <option value="true">Kompaniyasi bor</option>
          <option value="false">Jismoniy shaxslar</option>
        </Select>
        {admin && (
          <Select aria-label="Mas’ul filtri" value={filters.created_by} onChange={(e) => setFilter('created_by', e.target.value)}>
            <option value="">Barcha mas’ullar</option>
            {ownerOptions.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name}
              </option>
            ))}
          </Select>
        )}
        <div className="flex gap-2">
          <Select aria-label="Saralash" value={filters.ordering} onChange={(e) => setFilter('ordering', e.target.value)}>
            {ORDERINGS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          {dirty && (
            <IconButton label="Filtrlarni tozalash" className="border border-slate-700" onClick={() => { setFilters(INITIAL); setPage(1); }}>
              <RotateCcw className="h-4 w-4" />
            </IconButton>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        {list.error ? (
          <div className="p-4">
            <ErrorState message={list.error} onRetry={list.reload} />
          </div>
        ) : !data ? (
          <PageLoader />
        ) : data.items.length === 0 ? (
          <EmptyState
            title={dirty ? 'Filtr bo‘yicha mijoz topilmadi' : 'Hozircha mijoz yo‘q'}
            description={canCreateClient(user) && !dirty ? 'Birinchi mijozingizni qo‘shing' : undefined}
          />
        ) : (
          <div className={list.loading ? 'opacity-60 transition' : 'transition'}>
            {/* Planshet va desktop: jadval */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/50 text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Mijoz</th>
                    <th className="px-4 py-3 font-semibold">Kompaniya</th>
                    <th className="px-4 py-3 font-semibold">Telefon</th>
                    {admin && <th className="hidden px-4 py-3 font-semibold xl:table-cell">Mas’ul</th>}
                    <th className="hidden px-4 py-3 font-semibold lg:table-cell">Qo‘shilgan</th>
                    <th className="px-4 py-3 text-right font-semibold">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {data.items.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <button onClick={() => setViewId(c.id)} className="text-left">
                          <p className="font-semibold text-slate-100 hover:text-blue-300">{c.full_name}</p>
                          <p className="text-xs text-slate-500">{c.email || '—'}</p>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{c.company_name || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-300">{c.phone || '—'}</td>
                      {admin && <td className="hidden px-4 py-3 text-slate-400 xl:table-cell">{c.created_by_name || '—'}</td>}
                      <td className="hidden whitespace-nowrap px-4 py-3 text-slate-400 lg:table-cell">{formatDate(c.created_at)}</td>
                      <td className="px-4 py-3">{actions(c)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobil (375px): kartalar */}
            <ul className="divide-y divide-slate-800 md:hidden">
              {data.items.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 p-4">
                  <button onClick={() => setViewId(c.id)} className="min-w-0 text-left">
                    <p className="truncate font-semibold text-slate-100">{c.full_name}</p>
                    <p className="truncate text-xs text-slate-400">{c.company_name || 'Jismoniy shaxs'}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{c.phone || c.email || '—'}</p>
                  </button>
                  {actions(c)}
                </li>
              ))}
            </ul>

            <Pagination
              page={data.page}
              pages={data.pages}
              total={data.total}
              limit={data.limit}
              onPage={setPage}
              onLimit={(n) => {
                setLimit(n);
                setPage(1);
              }}
            />
          </div>
        )}
      </div>

      <ClientFormModal
        open={formOpen}
        client={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          list.reload();
        }}
      />
      <ClientDetailModal clientId={viewId} onClose={() => setViewId(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="Mijozni o‘chirish"
        message={<>&quot;{deleting?.full_name}&quot; mijozini o‘chirmoqchimisiz? O‘chirilgan mijozga yangi topshiriq biriktirib bo‘lmaydi.</>}
        confirmText="O‘chirish"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </AppLayout>
  );
}
