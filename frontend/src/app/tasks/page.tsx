'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { KanbanSquare, List, Plus, RotateCcw, Search } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { KanbanBoard } from '@/components/tasks/KanbanBoard';
import { TaskDetailModal } from '@/components/tasks/TaskDetailModal';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { TaskTable } from '@/components/tasks/TaskTable';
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
import { clientsApi, errorMessage, tasksApi, usersApi } from '@/lib/api';
import { canCreateTask, isEmployee } from '@/lib/permissions';
import { cn, PRIORITY_LABEL, STATUS_LABEL, TASK_PRIORITIES, TASK_STATUSES } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import type { Task, TaskStatus } from '@/types';

type View = 'kanban' | 'table';

const INITIAL = {
  search: '',
  status: '',
  priority: '',
  assigned_to: '',
  client: '',
  due_date: '',
  overdue: '',
  ordering: '-created_at',
};
type Filters = typeof INITIAL;

const ORDERINGS = [
  { value: '-created_at', label: 'Avval yangilari' },
  { value: 'due_date', label: 'Muddat (yaqini)' },
  { value: '-priority_rank', label: 'Ustuvorlik (yuqori)' },
  { value: 'priority_rank', label: 'Ustuvorlik (past)' },
  { value: 'title', label: 'Sarlavha (A–Z)' },
];

const KANBAN_LIMIT = 100;
const VIEW_KEY = 'tasks_view';

export default function TasksPage() {
  const user = useAuth((s) => s.user);
  const manage = canCreateTask(user);

  const [view, setView] = useState<View>('kanban');
  const [filters, setFilters] = useState<Filters>(INITIAL);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [ready, setReady] = useState(false);
  const search = useDebounce(filters.search.trim());

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // URL (?task=, ?overdue=, ?client=, ?status=) va saqlangan ko'rinishni bir marta o'qish
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const saved = localStorage.getItem(VIEW_KEY);
    if (saved === 'kanban' || saved === 'table') setView(saved);
    setFilters((f) => ({
      ...f,
      overdue: params.get('overdue') ?? '',
      client: params.get('client') ?? '',
      status: params.get('status') ?? '',
    }));
    if (params.get('task')) setOpenId(params.get('task'));
    setReady(true);
  }, []);

  const query = useMemo(() => {
    const kanban = view === 'kanban';
    return {
      search,
      status: kanban ? '' : filters.status, // Kanban ustunlari o'zi status bo'yicha ajratadi
      priority: filters.priority,
      assigned_to: filters.assigned_to,
      client: filters.client,
      due_date: filters.due_date,
      overdue: filters.overdue,
      ordering: kanban ? '-priority_rank' : filters.ordering,
      page: kanban ? 1 : page,
      limit: kanban ? KANBAN_LIMIT : limit,
    };
  }, [view, search, filters, page, limit]);

  const list = useFetch(() => tasksApi.list(query), JSON.stringify(query), ready);
  const clients = useFetch(() => clientsApi.list({ limit: 100, ordering: 'full_name' }), 'task-clients');
  const assignees = useFetch(usersApi.assignees, 'assignees', manage);
  const clientOptions = clients.data?.items ?? [];
  const assigneeOptions = assignees.data ?? [];

  const setFilter = useCallback((key: keyof Filters, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);

  const changeView = (next: View) => {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
  };

  /** Ro'yxatdagi bitta topshiriqni joyida yangilash (qayta yuklamasdan) */
  const patchTask = useCallback(
    (updated: Task) =>
      list.setData((prev) => prev && { ...prev, items: prev.items.map((t) => (t.id === updated.id ? updated : t)) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [list.setData],
  );

  const changeStatus = async (task: Task, status: TaskStatus) => {
    patchTask({ ...task, status }); // optimistik
    try {
      patchTask(await tasksApi.setStatus(task.id, status));
    } catch (err) {
      patchTask(task); // qaytarish
      toast.error(errorMessage(err));
    }
  };

  const openForm = (task: Task | null) => {
    setEditing(task);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      const res = await tasksApi.remove(deleting.id);
      toast.success(res.message);
      if (openId === deleting.id) setOpenId(null);
      setDeleting(null);
      // Jadvaldagi sahifaning oxirgi yozuvi o'chsa — oldingi sahifaga (bo'sh sahifa 404 bermasligi uchun)
      if (view === 'table' && data?.items.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const dirty = (Object.keys(INITIAL) as (keyof Filters)[]).some((k) => k !== 'ordering' && filters[k] !== INITIAL[k]);
  const data = list.data;

  return (
    <AppLayout title="Topshiriqlar">
      <PageHeader
        title="Topshiriqlar"
        description={isEmployee(user) ? 'Sizga biriktirilgan topshiriqlar' : 'Kanban doska va jadval ko‘rinishi'}
        actions={
          <>
            <div className="flex rounded-xl border border-slate-700 bg-slate-900 p-1" role="tablist" aria-label="Ko‘rinish">
              {([
                ['kanban', 'Kanban', KanbanSquare],
                ['table', 'Jadval', List],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={view === key}
                  onClick={() => changeView(key)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                    view === key ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            {manage && (
              <Button icon={<Plus className="h-4 w-4" />} onClick={() => openForm(null)}>
                Yangi topshiriq
              </Button>
            )}
          </>
        }
      />

      {/* Filtrlar: 375px — 1 ustun, 768px — 2, 1024px — 4, 1440px — 4 */}
      <div className="card mb-4 grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            aria-label="Qidiruv"
            placeholder="Sarlavha, tavsif yoki mijoz bo‘yicha qidirish..."
            className="pl-9"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>
        {view === 'table' && (
          <Select aria-label="Holat" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">Barcha holatlar</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </Select>
        )}
        <Select aria-label="Ustuvorlik" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">Barcha ustuvorliklar</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABEL[p]}
            </option>
          ))}
        </Select>
        {manage && (
          <Select aria-label="Xodim" value={filters.assigned_to} onChange={(e) => setFilter('assigned_to', e.target.value)}>
            <option value="">Barcha xodimlar</option>
            {assigneeOptions.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name}
              </option>
            ))}
          </Select>
        )}
        <Select aria-label="Mijoz" value={filters.client} onChange={(e) => setFilter('client', e.target.value)}>
          <option value="">Barcha mijozlar</option>
          {clientOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name}
            </option>
          ))}
        </Select>
        <Input type="date" aria-label="Muddat sanasi" value={filters.due_date} onChange={(e) => setFilter('due_date', e.target.value)} />
        <Select aria-label="Muddat holati" value={filters.overdue} onChange={(e) => setFilter('overdue', e.target.value)}>
          <option value="">Muddat: barchasi</option>
          <option value="true">Faqat muddati o‘tgan</option>
          <option value="false">Muddati o‘tmagan</option>
        </Select>
        <div className="flex gap-2">
          {view === 'table' && (
            <Select aria-label="Saralash" value={filters.ordering} onChange={(e) => setFilter('ordering', e.target.value)}>
              {ORDERINGS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
          {dirty && (
            <Button variant="secondary" icon={<RotateCcw className="h-4 w-4" />} onClick={() => { setFilters(INITIAL); setPage(1); }}>
              Tozalash
            </Button>
          )}
        </div>
      </div>

      {list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : !data ? (
        <PageLoader />
      ) : view === 'kanban' ? (
        <div className={list.loading ? 'opacity-60 transition' : 'transition'}>
          {data.total > KANBAN_LIMIT && (
            <p className="mb-3 text-xs text-amber-300">
              Doskada birinchi {KANBAN_LIMIT} ta topshiriq ko‘rsatilmoqda (jami {data.total}). Filtrdan foydalaning yoki jadvalga o‘ting.
            </p>
          )}
          <KanbanBoard tasks={data.items} onOpen={(t) => setOpenId(t.id)} onStatusChange={changeStatus} />
        </div>
      ) : (
        <div className={cn('card overflow-hidden', list.loading && 'opacity-60')}>
          {data.items.length === 0 ? (
            <EmptyState title={dirty ? 'Filtr bo‘yicha topshiriq topilmadi' : 'Hozircha topshiriq yo‘q'} />
          ) : (
            <>
              <TaskTable
                tasks={data.items}
                onOpen={(t) => setOpenId(t.id)}
                onEdit={openForm}
                onDelete={setDeleting}
                onStatusChange={changeStatus}
              />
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
            </>
          )}
        </div>
      )}

      <TaskDetailModal
        taskId={openId}
        assignees={assigneeOptions}
        onClose={() => setOpenId(null)}
        onChanged={patchTask}
        onEdit={(t) => {
          setOpenId(null);
          openForm(t);
        }}
        onDelete={setDeleting}
      />
      <TaskFormModal
        open={formOpen}
        task={editing}
        clients={clientOptions}
        assignees={assigneeOptions}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          setFormOpen(false);
          if (editing) patchTask(saved);
          else list.reload();
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        title="Topshiriqni o‘chirish"
        message={<>&quot;{deleting?.title}&quot; topshirig‘i va uning izohlari butunlay o‘chiriladi.</>}
        confirmText="O‘chirish"
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </AppLayout>
  );
}
