'use client';

import Link from 'next/link';
import { Building, Mail, MapPin, Phone, UserRound } from 'lucide-react';
import { EmptyState, ErrorState, Modal, PageLoader, StatusBadge } from '@/components/ui';
import { useFetch } from '@/hooks/useFetch';
import { clientsApi, tasksApi } from '@/lib/api';
import { formatDate } from '@/lib/utils';

/** Mijoz tafsiloti: GET /clients/{id}/ + shu mijozning topshiriqlari GET /tasks/?client={id} */
export function ClientDetailModal({ clientId, onClose }: { clientId: string | null; onClose: () => void }) {
  const open = !!clientId;
  const detail = useFetch(() => clientsApi.get(clientId!), `client-${clientId}`, open);
  const tasks = useFetch(() => tasksApi.list({ client: clientId!, limit: 5, ordering: '-created_at' }), `client-tasks-${clientId}`, open);
  const c = detail.data;

  const rows = c
    ? [
        { icon: Building, label: 'Kompaniya', value: c.company_name },
        { icon: Phone, label: 'Telefon', value: c.phone },
        { icon: Mail, label: 'Email', value: c.email },
        { icon: MapPin, label: 'Manzil', value: c.address },
        { icon: UserRound, label: 'Mas’ul', value: c.created_by_name },
      ]
    : [];

  return (
    <Modal open={open} onClose={onClose} title={c?.full_name || 'Mijoz'} size="lg">
      {detail.error ? (
        <ErrorState message={detail.error} onRetry={detail.reload} />
      ) : !c || detail.loading ? (
        <PageLoader />
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {rows.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Icon className="h-3.5 w-3.5" /> {label}
                </dt>
                <dd className="mt-1 break-words text-sm text-slate-100">{value || '—'}</dd>
              </div>
            ))}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <dt className="text-[11px] text-slate-500">Qo‘shilgan sana</dt>
              <dd className="mt-1 text-sm text-slate-100">{formatDate(c.created_at, true)}</dd>
            </div>
          </dl>
          {c.description && <p className="whitespace-pre-line rounded-xl bg-slate-900/40 p-3 text-sm text-slate-300">{c.description}</p>}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Topshiriqlar ({tasks.data?.total ?? 0})</h3>
              <Link href={`/tasks?client=${c.id}`} className="text-xs font-semibold text-blue-400 hover:text-blue-300">
                Hammasini ko‘rish
              </Link>
            </div>
            {tasks.loading && !tasks.data ? (
              <PageLoader />
            ) : tasks.data?.items.length ? (
              <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800">
                {tasks.data.items.map((t) => (
                  <li key={t.id}>
                    <Link href={`/tasks?task=${t.id}`} className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-slate-800/40">
                      <span className="truncate text-sm text-slate-200">{t.title}</span>
                      <StatusBadge status={t.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Bu mijozda topshiriq yo‘q" />
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
