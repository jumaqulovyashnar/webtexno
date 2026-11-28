'use client';

import { useState } from 'react';
import { Calendar, Pencil, Trash2, UserRound, Briefcase } from 'lucide-react';
import {
  Button,
  ErrorState,
  Field,
  Modal,
  OverdueBadge,
  PageLoader,
  PriorityBadge,
  Select,
  StatusBadge,
} from '@/components/ui';
import { useFetch } from '@/hooks/useFetch';
import { errorMessage, tasksApi } from '@/lib/api';
import { canChangeStatus, canEditTask } from '@/lib/permissions';
import { formatDate, STATUS_LABEL, TASK_STATUSES } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import type { Task, TaskStatus, UserShort } from '@/types';
import { TaskComments } from './TaskComments';

interface Props {
  taskId: string | null;
  assignees: UserShort[];
  onClose: () => void;
  onChanged: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

/** Topshiriq tafsiloti: GET /tasks/{id}/, PATCH /status/, PATCH /assign/, izohlar */
export function TaskDetailModal({ taskId, assignees, onClose, onChanged, onEdit, onDelete }: Props) {
  const user = useAuth((s) => s.user);
  const detail = useFetch(() => tasksApi.get(taskId!), `task-${taskId}`, !!taskId);
  const [saving, setSaving] = useState<'status' | 'assign' | null>(null);
  const task = detail.data;

  const apply = (updated: Task) => {
    detail.setData(updated);
    onChanged(updated);
  };

  const changeStatus = async (status: TaskStatus) => {
    if (!task) return;
    setSaving('status');
    try {
      apply(await tasksApi.setStatus(task.id, status));
      toast.success(`Holat: ${STATUS_LABEL[status]}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  const changeAssignee = async (assignedTo: string) => {
    if (!task) return;
    setSaving('assign');
    try {
      apply(await tasksApi.assign(task.id, assignedTo || null));
      toast.success('Xodim biriktirildi');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  const editable = !!task && canEditTask(user, task);

  return (
    <Modal open={!!taskId} onClose={onClose} title={task?.title || 'Topshiriq'} size="xl">
      {detail.error ? (
        <ErrorState message={detail.error} onRetry={detail.reload} />
      ) : !task || task.id !== taskId ? (
        <PageLoader />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {task.is_overdue && <OverdueBadge />}
            </div>
            <p className="whitespace-pre-line break-words text-sm text-slate-300">{task.description || 'Tavsif kiritilmagan.'}</p>
            <TaskComments
              taskId={task.id}
              onCountChange={(delta) => onChanged({ ...task, comments_count: task.comments_count + delta })}
            />
          </div>

          <aside className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
            <Field label="Holat">
              <Select
                value={task.status}
                disabled={!canChangeStatus(user, task) || saving === 'status'}
                onChange={(e) => changeStatus(e.target.value as TaskStatus)}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Biriktirilgan xodim">
              {editable ? (
                <Select value={task.assigned_to_id ?? ''} disabled={saving === 'assign'} onChange={(e) => changeAssignee(e.target.value)}>
                  <option value="">Biriktirilmagan</option>
                  {task.assigned_to_id && !assignees.some((u) => u.id === task.assigned_to_id) && (
                    <option value={task.assigned_to_id}>{task.assigned_to_name}</option>
                  )}
                  {assignees.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name}
                    </option>
                  ))}
                </Select>
              ) : (
                <p className="flex items-center gap-2 text-sm text-slate-200">
                  <UserRound className="h-4 w-4 text-slate-500" /> {task.assigned_to_name || 'Biriktirilmagan'}
                </p>
              )}
            </Field>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="label">Mijoz</dt>
                <dd className="flex items-center gap-2 text-slate-200">
                  <Briefcase className="h-4 w-4 text-slate-500" />
                  {task.client_name}
                  {task.client_company && <span className="text-slate-500">· {task.client_company}</span>}
                </dd>
              </div>
              <div>
                <dt className="label">Muddat</dt>
                <dd className={task.is_overdue ? 'flex items-center gap-2 font-semibold text-rose-400' : 'flex items-center gap-2 text-slate-200'}>
                  <Calendar className="h-4 w-4" /> {formatDate(task.due_date, true)}
                </dd>
              </div>
              <div>
                <dt className="label">Yaratgan</dt>
                <dd className="text-slate-200">
                  {task.created_by_name} <span className="text-xs text-slate-500">· {formatDate(task.created_at, true)}</span>
                </dd>
              </div>
            </dl>
            {editable && (
              <div className="flex gap-2 border-t border-slate-800 pt-4">
                <Button variant="secondary" size="sm" className="flex-1" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => onEdit(task)}>
                  Tahrirlash
                </Button>
                <Button variant="danger" size="sm" className="flex-1" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => onDelete(task)}>
                  O‘chirish
                </Button>
              </div>
            )}
          </aside>
        </div>
      )}
    </Modal>
  );
}
