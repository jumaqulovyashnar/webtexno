'use client';

import { useState, type DragEvent } from 'react';
import { Calendar, GripVertical, MessageSquare } from 'lucide-react';
import { Avatar, OverdueBadge, PriorityBadge } from '@/components/ui';
import { canChangeStatus } from '@/lib/permissions';
import { cn, formatDate, STATUS_LABEL, STATUS_STYLE, TASK_STATUSES } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import type { Task, TaskStatus } from '@/types';

interface Props {
  tasks: Task[];
  onOpen: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
}

/**
 * Kanban: New / In Progress / Completed / Cancelled.
 * Desktop — drag & drop; sensorli ekranlarda kartadagi select orqali holat o'zgaradi.
 * 375px: ustunlar gorizontal suriladi, 768–1279px: 2 ustun, 1280px+: 4 ustun.
 */
export function KanbanBoard({ tasks, onOpen, onStatusChange }: Props) {
  const user = useAuth((s) => s.user);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  const onDrop = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDragOver(null);
    const task = tasks.find((t) => t.id === e.dataTransfer.getData('text/plain'));
    if (task && task.status !== status && canChangeStatus(user, task)) onStatusChange(task, status);
  };

  return (
    <div className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:px-0 md:grid md:snap-none md:grid-cols-2 md:overflow-visible xl:grid-cols-4">
      {TASK_STATUSES.map((status) => {
        const column = tasks.filter((t) => t.status === status);
        return (
          <section
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(status);
            }}
            onDragLeave={() => setDragOver((s) => (s === status ? null : s))}
            onDrop={(e) => onDrop(e, status)}
            className={cn(
              'flex w-[85vw] max-w-[340px] shrink-0 snap-start flex-col rounded-2xl border bg-[#0b1120] p-3 transition md:w-auto md:max-w-none',
              STATUS_STYLE[status].column,
              dragOver === status && 'bg-blue-500/5 ring-2 ring-blue-500/40',
            )}
          >
            <header className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
                <span className={cn('h-2 w-2 rounded-full', STATUS_STYLE[status].dot)} />
                {STATUS_LABEL[status]}
              </h3>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">{column.length}</span>
            </header>

            <div className="flex min-h-[120px] flex-1 flex-col gap-2.5 md:max-h-[65vh] md:overflow-y-auto md:pr-1">
              {column.length === 0 && (
                <div className="flex h-24 items-center justify-center rounded-xl border-2 border-dashed border-slate-800 text-xs text-slate-600">
                  Topshiriq yo‘q
                </div>
              )}
              {column.map((task) => {
                const movable = canChangeStatus(user, task);
                return (
                  <article
                    key={task.id}
                    draggable={movable}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', task.id)}
                    onClick={() => onOpen(task)}
                    className={cn(
                      'group cursor-pointer rounded-xl border border-slate-800 bg-[#111a2e] p-3 transition hover:border-slate-600',
                      task.is_overdue && 'border-rose-500/40',
                    )}
                  >
                    <div className="mb-2 flex items-start gap-2">
                      {movable && <GripVertical className="mt-0.5 hidden h-4 w-4 shrink-0 cursor-grab text-slate-600 md:block" />}
                      <p className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-100">{task.title}</p>
                    </div>
                    <p className="mb-2.5 truncate text-xs text-slate-500">{task.client_name}</p>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <PriorityBadge priority={task.priority} />
                      {task.is_overdue && <OverdueBadge />}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Avatar name={task.assigned_to_name} className="h-6 w-6 text-[9px]" />
                        <span className="truncate">{task.assigned_to_name || 'Biriktirilmagan'}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2.5">
                        {task.comments_count > 0 && (
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" /> {task.comments_count}
                          </span>
                        )}
                        {task.due_date && (
                          <span className={cn('flex items-center gap-1', task.is_overdue && 'font-semibold text-rose-400')}>
                            <Calendar className="h-3 w-3" /> {formatDate(task.due_date)}
                          </span>
                        )}
                      </span>
                    </div>
                    {movable && (
                      <select
                        aria-label="Holatni o‘zgartirish"
                        value={task.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
                        className="mt-3 w-full rounded-lg border border-slate-700 bg-[#0a1020] px-2 py-1.5 text-xs text-slate-200 md:hidden"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
