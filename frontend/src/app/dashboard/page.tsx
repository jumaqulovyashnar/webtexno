'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { AlertTriangle, ArrowRight, Briefcase, CheckCircle2, KanbanSquare, Users } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { PriorityBars, StatusDonut, WeeklyChart } from '@/components/dashboard/Charts';
import { EmptyState, ErrorState, OverdueBadge, PageHeader, PageLoader, PriorityBadge, StatusBadge } from '@/components/ui';
import { useFetch } from '@/hooks/useFetch';
import { dashboardApi } from '@/lib/api';
import { isAdmin, isEmployee } from '@/lib/permissions';
import { cn, formatDate } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import type { Task } from '@/types';

function StatCard({ label, value, hint, icon, tone }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; tone: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">{value}</p>
        </div>
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tone)}>{icon}</span>
      </div>
      {hint && <p className="mt-3 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

function Panel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function TaskList({ tasks, empty }: { tasks: Task[]; empty: string }) {
  if (!tasks.length) return <EmptyState title={empty} />;
  return (
    <ul className="divide-y divide-slate-800">
      {tasks.map((task) => (
        <li key={task.id}>
          <Link
            href={`/tasks?task=${task.id}`}
            className="flex flex-col gap-2 py-3 transition hover:bg-slate-800/30 sm:flex-row sm:items-center sm:justify-between sm:px-2"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-100">{task.title}</p>
              <p className="truncate text-xs text-slate-500">
                {task.client_name} · {task.assigned_to_name || 'Biriktirilmagan'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {task.is_overdue && <OverdueBadge />}
              <PriorityBadge priority={task.priority} />
              <StatusBadge status={task.status} />
              <span className={cn('text-xs', task.is_overdue ? 'font-semibold text-rose-400' : 'text-slate-500')}>
                {formatDate(task.due_date)}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const user = useAuth((s) => s.user);
  // Ikki endpoint parallel yuklanadi
  const summary = useFetch(dashboardApi.summary, 'summary');
  const lists = useFetch(dashboardApi.tasks, 'lists');

  const s = summary.data;
  const scope = isAdmin(user) ? 'Butun korxona bo‘yicha' : isEmployee(user) ? 'Sizga biriktirilgan topshiriqlar bo‘yicha' : 'Sizning mijoz va topshiriqlaringiz bo‘yicha';

  return (
    <AppLayout title="Dashboard">
      <PageHeader title={`Salom, ${user?.first_name || user?.full_name}!`} description={`${scope} statistika`} />

      {summary.error ? (
        <ErrorState message={summary.error} onRetry={summary.reload} />
      ) : !s ? (
        <PageLoader />
      ) : (
        <div className="space-y-5">
          <div className={cn('grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4', isAdmin(user) ? 'xl:grid-cols-5' : 'xl:grid-cols-4')}>
            <StatCard
              label="Mijozlar"
              value={s.total_clients}
              hint={`Shu oy: +${s.new_clients_this_month}`}
              icon={<Briefcase className="h-5 w-5 text-blue-300" />}
              tone="bg-blue-500/15"
            />
            <StatCard
              label="Topshiriqlar"
              value={s.total_tasks}
              hint={`Jarayonda: ${s.tasks_by_status['In Progress'] || 0}`}
              icon={<KanbanSquare className="h-5 w-5 text-violet-300" />}
              tone="bg-violet-500/15"
            />
            <StatCard
              label="Muddati o‘tgan"
              value={s.overdue_tasks_count}
              hint="Yakunlanmagan va muddati o‘tgan"
              icon={<AlertTriangle className="h-5 w-5 text-rose-300" />}
              tone="bg-rose-500/15"
            />
            <StatCard
              label="Bajarilgan"
              value={`${s.completion_rate}%`}
              hint={`${s.completed_tasks_count} ta topshiriq bajarildi`}
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-300" />}
              tone="bg-emerald-500/15"
            />
            {isAdmin(user) && (
              <StatCard
                label="Faol foydalanuvchilar"
                value={s.active_users_count ?? 0}
                icon={<Users className="h-5 w-5 text-amber-300" />}
                tone="bg-amber-500/15"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <Panel title="Holatlar bo‘yicha">
              <StatusDonut data={s.tasks_by_status} total={s.total_tasks} />
            </Panel>
            <Panel title="Ustuvorlik bo‘yicha">
              <PriorityBars data={s.tasks_by_priority} />
            </Panel>
            <div className="lg:col-span-2 xl:col-span-1">
              <Panel title="Oxirgi 7 kun">
                <WeeklyChart data={s.tasks_last_7_days} />
              </Panel>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        {lists.error ? (
          <div className="xl:col-span-2">
            <ErrorState message={lists.error} onRetry={lists.reload} />
          </div>
        ) : (
          <>
            <Panel
              title={`Muddati o‘tgan topshiriqlar (${lists.data?.overdue_tasks.length ?? 0})`}
              action={
                <Link href="/tasks?overdue=true" className="flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300">
                  Hammasi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {lists.loading && !lists.data ? <PageLoader /> : <TaskList tasks={lists.data?.overdue_tasks ?? []} empty="Muddati o‘tgan topshiriq yo‘q" />}
            </Panel>
            <Panel
              title="Oxirgi topshiriqlar"
              action={
                <Link href="/tasks" className="flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300">
                  Hammasi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {lists.loading && !lists.data ? <PageLoader /> : <TaskList tasks={lists.data?.recent_tasks ?? []} empty="Hozircha topshiriq yo‘q" />}
            </Panel>
          </>
        )}
      </div>
    </AppLayout>
  );
}
