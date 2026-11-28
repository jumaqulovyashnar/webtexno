'use client';

import { Eye, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { IconButton, OverdueBadge, PriorityBadge, StatusBadge } from '@/components/ui';
import { canChangeStatus, canEditTask } from '@/lib/permissions';
import { cn, formatDate, STATUS_LABEL, TASK_STATUSES } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import type { Task, TaskStatus } from '@/types';

interface Props {
  tasks: Task[];
  onOpen: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
}

export function TaskTable({ tasks, onOpen, onEdit, onDelete, onStatusChange }: Props) {
  const user = useAuth((s) => s.user);

  const statusControl = (task: Task) =>
    canChangeStatus(user, task) ? (
      <select
        aria-label="Holat"
        value={task.status}
        onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
        className="rounded-lg border border-slate-700 bg-[#0a1020] px-2 py-1.5 text-xs text-slate-200"
      >
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
    ) : (
      <StatusBadge status={task.status} />
    );

  const actions = (task: Task) => (
    <div className="flex items-center justify-end gap-1">
      <IconButton label="Ko‘rish" onClick={() => onOpen(task)}>
        <Eye className="h-4 w-4" />
      </IconButton>
      {canEditTask(user, task) && (
        <>
          <IconButton label="Tahrirlash" onClick={() => onEdit(task)}>
            <Pencil className="h-4 w-4" />
          </IconButton>
          <IconButton label="O‘chirish" className="hover:bg-rose-500/10 hover:text-rose-300" onClick={() => onDelete(task)}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </>
      )}
    </div>
  );

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-900/50 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Topshiriq</th>
              <th className="hidden px-4 py-3 font-semibold lg:table-cell">Mijoz</th>
              <th className="px-4 py-3 font-semibold">Xodim</th>
              <th className="px-4 py-3 font-semibold">Holat</th>
              <th className="px-4 py-3 font-semibold">Ustuvorlik</th>
              <th className="px-4 py-3 font-semibold">Muddat</th>
              <th className="px-4 py-3 text-right font-semibold">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {tasks.map((task) => (
              <tr key={task.id} className="hover:bg-slate-800/30">
                <td className="max-w-[280px] px-4 py-3">
                  <button onClick={() => onOpen(task)} className="text-left">
                    <p className="truncate font-semibold text-slate-100 hover:text-blue-300">{task.title}</p>
                    <p className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="truncate lg:hidden">{task.client_name}</span>
                      {task.comments_count > 0 && (
                        <span className="flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" /> {task.comments_count}
                        </span>
                      )}
                    </p>
                  </button>
                </td>
                <td className="hidden px-4 py-3 text-slate-300 lg:table-cell">{task.client_name}</td>
                <td className="px-4 py-3 text-slate-300">{task.assigned_to_name || '—'}</td>
                <td className="px-4 py-3">{statusControl(task)}</td>
                <td className="px-4 py-3">
                  <PriorityBadge priority={task.priority} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className={cn('text-xs', task.is_overdue ? 'font-semibold text-rose-400' : 'text-slate-400')}>
                    {formatDate(task.due_date)}
                  </span>
                </td>
                <td className="px-4 py-3">{actions(task)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-800 md:hidden">
        {tasks.map((task) => (
          <li key={task.id} className="space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-2">
              <button onClick={() => onOpen(task)} className="min-w-0 text-left">
                <p className="break-words font-semibold text-slate-100">{task.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {task.client_name} · {task.assigned_to_name || 'Biriktirilmagan'}
                </p>
              </button>
              {actions(task)}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {statusControl(task)}
              <PriorityBadge priority={task.priority} />
              {task.is_overdue && <OverdueBadge />}
              <span className="text-xs text-slate-500">{formatDate(task.due_date)}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
