'use client';

import type { DailyCount, TaskPriority, TaskStatus } from '@/types';
import { PRIORITY_LABEL, STATUS_LABEL, TASK_PRIORITIES, TASK_STATUSES } from '@/lib/utils';

const STATUS_COLOR: Record<TaskStatus, string> = {
  New: '#38bdf8',
  'In Progress': '#fbbf24',
  Completed: '#34d399',
  Cancelled: '#94a3b8',
};

const PRIORITY_COLOR: Record<TaskPriority, string> = {
  Low: '#94a3b8',
  Medium: '#60a5fa',
  High: '#fb923c',
  Urgent: '#f43f5e',
};

/** Holatlar bo'yicha donut diagramma (SVG, kutubxonasiz) */
export function StatusDonut({ data, total }: { data: Record<TaskStatus, number>; total: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label="Topshiriqlar holati diagrammasi">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#1e293b" strokeWidth="18" />
          {total > 0 &&
            TASK_STATUSES.map((status) => {
              const value = data[status] || 0;
              const length = (value / total) * circumference;
              const circle = (
                <circle
                  key={status}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={STATUS_COLOR[status]}
                  strokeWidth="18"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                >
                  <title>{`${STATUS_LABEL[status]}: ${value}`}</title>
                </circle>
              );
              offset += length;
              return circle;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white">{total}</span>
          <span className="text-[11px] text-slate-500">jami</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-3 sm:grid-cols-1">
        {TASK_STATUSES.map((status) => (
          <li key={status} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[status] }} />
              {STATUS_LABEL[status]}
            </span>
            <span className="font-semibold text-white">{data[status] || 0}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ustuvorlik bo'yicha gorizontal bar diagramma */
export function PriorityBars({ data }: { data: Record<TaskPriority, number> }) {
  const max = Math.max(1, ...TASK_PRIORITIES.map((p) => data[p] || 0));
  return (
    <ul className="space-y-3.5">
      {TASK_PRIORITIES.map((priority) => {
        const value = data[priority] || 0;
        return (
          <li key={priority}>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">{PRIORITY_LABEL[priority]}</span>
              <span className="font-semibold text-white">{value}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${(value / max) * 100}%`, background: PRIORITY_COLOR[priority] }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Oxirgi 7 kun: yaratilgan va bajarilgan topshiriqlar (ustunli diagramma) */
export function WeeklyChart({ data }: { data: DailyCount[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.created, d.completed]));
  return (
    <div>
      <div className="flex h-44 items-end gap-2 sm:gap-3">
        {data.map((day) => {
          const label = new Date(`${day.date}T00:00:00`).toLocaleDateString('uz-UZ', { weekday: 'short' });
          return (
            <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div className="flex h-full w-full items-end justify-center gap-1">
                <div
                  className="w-full max-w-[14px] rounded-t bg-blue-500/80"
                  style={{ height: `${(day.created / max) * 100}%`, minHeight: day.created ? 4 : 0 }}
                  title={`Yaratilgan: ${day.created}`}
                />
                <div
                  className="w-full max-w-[14px] rounded-t bg-emerald-400/80"
                  style={{ height: `${(day.completed / max) * 100}%`, minHeight: day.completed ? 4 : 0 }}
                  title={`Bajarilgan: ${day.completed}`}
                />
              </div>
              <span className="text-[10px] capitalize text-slate-500">{label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> Yaratilgan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Bajarilgan
        </span>
      </div>
    </div>
  );
}
