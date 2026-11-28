import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { TaskPriority, TaskStatus, UserRole } from '@/types';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const TASK_STATUSES: TaskStatus[] = ['New', 'In Progress', 'Completed', 'Cancelled'];
export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
export const USER_ROLES: UserRole[] = ['admin', 'manager', 'employee'];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  New: 'Yangi',
  'In Progress': 'Jarayonda',
  Completed: 'Bajarildi',
  Cancelled: 'Bekor qilindi',
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  Low: 'Past',
  Medium: 'O‘rtacha',
  High: 'Yuqori',
  Urgent: 'Shoshilinch',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Admin',
  manager: 'Menejer',
  employee: 'Xodim',
};

export const STATUS_STYLE: Record<TaskStatus, { badge: string; dot: string; column: string }> = {
  New: { badge: 'bg-sky-500/10 text-sky-300 border-sky-500/30', dot: 'bg-sky-400', column: 'border-sky-500/30' },
  'In Progress': {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    column: 'border-amber-500/30',
  },
  Completed: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
    column: 'border-emerald-500/30',
  },
  Cancelled: {
    badge: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
    dot: 'bg-slate-400',
    column: 'border-slate-500/30',
  },
};

export const PRIORITY_STYLE: Record<TaskPriority, string> = {
  Low: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
  Medium: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  High: 'bg-orange-500/10 text-orange-300 border-orange-500/30',
  Urgent: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
};

export const ROLE_STYLE: Record<UserRole, string> = {
  admin: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  manager: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  employee: 'bg-teal-500/10 text-teal-300 border-teal-500/30',
};

export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('uz-UZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

/** ISO sanani <input type="datetime-local"> qiymatiga (mahalliy vaqt) aylantiradi */
export function toDateTimeInput(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function fromDateTimeInput(value: string | null | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}

export const initials = (name: string | null | undefined) =>
  (name || '?')
    .split(/[\s@]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
