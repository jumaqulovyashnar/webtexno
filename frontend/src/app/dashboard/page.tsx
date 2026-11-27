'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { useDashboardStore } from '@/store/useDashboardStore';
import { TaskStatus, TaskPriority } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  Users2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  KanbanSquare,
  ArrowRight,
  RefreshCw,
  Plus,
  Sparkles,
  BarChart3,
  Layers,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, isAdmin, isManager, isEmployee } = useAuth();
  const { summary, tasksData, isLoading, error, fetchDashboard } = useDashboardStore();

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case 'New':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'In Progress':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'Completed':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'Cancelled':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <AppLayout title="Boshqaruv paneli (Dashboard)">
      {isLoading && !summary ? (
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
          <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-slate-400 font-medium">Boshqaruv paneli yuklanmoqda...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between shadow-lg">
          <span>{error}</span>
          <button
            onClick={() => fetchDashboard()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 rounded-xl transition text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Qayta urinish
          </button>
        </div>
      ) : (
        <div className="space-y-7">
          {/* Top greeting hero banner */}
          <div className="relative overflow-hidden rounded-2xl p-6 sm:p-7 bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-[#0e1629] border border-blue-900/40 shadow-xl">
            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Xush kelibsiz, {user?.first_name || user?.email}!</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                  {isAdmin
                    ? "Tizimning to‘liq analitikasi va boshqaruvi"
                    : isManager
                    ? "Mijozlar va topshiriqlarni nazorat qilish paneli"
                    : "Sizning shaxsiy topshiriqlaringiz va rejalar"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
                  {isAdmin
                    ? "Barcha mijozlar, xodimlar va loyiha vazifalari yagona markazda"
                    : isManager
                    ? "O‘z mijozlaringiz bazasi va xodimlarga yo‘naltirilgan topshiriqlar holati"
                    : "Sizga biriktirilgan vazifalar va ularning bajarilish jarayoni"}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/tasks"
                  className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2"
                >
                  <KanbanSquare className="w-4 h-4" />
                  <span>Kanban doskasi</span>
                </Link>
                {(isAdmin || isManager) && (
                  <Link
                    href="/clients"
                    className="px-4 py-2.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 text-xs font-bold rounded-xl border border-slate-700/80 transition flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Mijoz qo‘shish</span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {/* Total Tasks */}
            <div className="p-5 rounded-2xl bg-[#0f1527] border border-slate-800 hover:border-blue-500/40 shadow-xl transition-all duration-200 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Jami topshiriqlar</span>
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                  <KanbanSquare className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white">
                  {summary?.total_tasks || 0}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">ta vazifa</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>Barcha holatlardagi topshiriqlar</span>
              </p>
            </div>

            {/* Total Clients */}
            <div className="p-5 rounded-2xl bg-[#0f1527] border border-slate-800 hover:border-indigo-500/40 shadow-xl transition-all duration-200 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  {isEmployee ? "Mijozlar (ko'rish)" : "Faol mijozlar"}
                </span>
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                  <Users2 className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white">
                  {summary?.total_clients || 0}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">ta korxona</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                <Users2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>{isEmployee ? "Vazifalar bo‘yicha bog‘langan" : "Korxona mijozlar bazasi"}</span>
              </p>
            </div>

            {/* Completed Tasks */}
            <div className="p-5 rounded-2xl bg-[#0f1527] border border-slate-800 hover:border-emerald-500/40 shadow-xl transition-all duration-200 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Bajarildi</span>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-emerald-400">
                  {summary?.completed_tasks_count || 0}
                </span>
                <span className="text-[11px] text-emerald-500/70 font-medium">yakunlangan</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Muvaffaqiyatli yakunlangan vazifalar</span>
              </p>
            </div>

            {/* Overdue Tasks */}
            <div className="p-5 rounded-2xl bg-[#0f1527] border border-slate-800 hover:border-rose-500/40 shadow-xl transition-all duration-200 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">Muddati o‘tgan</span>
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 group-hover:scale-110 transition-transform">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-rose-400">
                  {summary?.overdue_tasks_count || 0}
                </span>
                <span className="text-[11px] text-rose-500/70 font-medium">shoshilinch</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>Tezkor e‘tibor talab qilinadi</span>
              </p>
            </div>
          </div>

          {/* Visual Breakdown / Modern Progress Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Status Breakdown */}
            <div className="p-6 rounded-2xl bg-[#0f1527] border border-slate-800 shadow-xl">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    Topshiriqlar holati taqsimoti
                  </h3>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  Jami: {summary?.total_tasks || 0} ta
                </span>
              </div>

              <div className="space-y-4">
                {Object.entries(summary?.tasks_by_status || {}).map(([status, count]) => {
                  const total = summary?.total_tasks || 1;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-xs mb-1.5 font-medium">
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              status === 'Completed'
                                ? 'bg-emerald-400'
                                : status === 'In Progress'
                                ? 'bg-amber-400'
                                : status === 'New'
                                ? 'bg-blue-400'
                                : 'bg-slate-400'
                            }`}
                          />
                          {status}
                        </span>
                        <span className="text-slate-400">
                          {count} ta <strong className="text-slate-200">({pct}%)</strong>
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-900/90 rounded-full overflow-hidden p-0.5 border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            status === 'Completed'
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              : status === 'In Progress'
                              ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                              : status === 'New'
                              ? 'bg-gradient-to-r from-blue-500 to-cyan-400'
                              : 'bg-slate-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Priority Breakdown */}
            <div className="p-6 rounded-2xl bg-[#0f1527] border border-slate-800 shadow-xl">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    Muhimlik (Priority) bo‘yicha taqsimot
                  </h3>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  Darajalar
                </span>
              </div>

              <div className="space-y-4">
                {Object.entries(summary?.tasks_by_priority || {}).map(([priority, count]) => {
                  const total = summary?.total_tasks || 1;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={priority}>
                      <div className="flex justify-between text-xs mb-1.5 font-medium">
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              priority === 'Urgent'
                                ? 'bg-rose-400'
                                : priority === 'High'
                                ? 'bg-amber-400'
                                : priority === 'Medium'
                                ? 'bg-blue-400'
                                : 'bg-slate-400'
                            }`}
                          />
                          {priority}
                        </span>
                        <span className="text-slate-400">
                          {count} ta <strong className="text-slate-200">({pct}%)</strong>
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-900/90 rounded-full overflow-hidden p-0.5 border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            priority === 'Urgent'
                              ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                              : priority === 'High'
                              ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                              : priority === 'Medium'
                              ? 'bg-gradient-to-r from-blue-500 to-cyan-400'
                              : 'bg-slate-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Overdue and Recent Tasks Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Overdue Tasks List */}
            <div className="p-6 rounded-2xl bg-[#0f1527] border border-slate-800 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Muddati o‘tgan topshiriqlar ({tasksData?.overdue_tasks?.length || 0})
                    </h3>
                  </div>
                  <Link href="/tasks" className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1">
                    <span>Barchasi</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {tasksData?.overdue_tasks && tasksData.overdue_tasks.length > 0 ? (
                  <div className="space-y-2.5">
                    {tasksData.overdue_tasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-3.5 rounded-xl bg-slate-900/90 border border-rose-500/25 hover:border-rose-500/50 transition flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                            Mijoz: <span className="text-slate-300">{task.client_name}</span> {task.assigned_to_name ? `• Xodim: ${task.assigned_to_name}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 text-[10px] font-bold text-rose-400 px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/20">
                          Overdue
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-500 text-xs">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500/30 mx-auto mb-2" />
                    Muddati o‘tgan vazifalar yo‘q. Barchasi reja asosida ketmoqda!
                  </div>
                )}
              </div>
            </div>

            {/* Recent Tasks List */}
            <div className="p-6 rounded-2xl bg-[#0f1527] border border-slate-800 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      So‘nggi topshiriqlar ({tasksData?.recent_tasks?.length || 0})
                    </h3>
                  </div>
                  <Link href="/tasks" className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1">
                    <span>Barchasi</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {tasksData?.recent_tasks && tasksData.recent_tasks.length > 0 ? (
                  <div className="space-y-2.5">
                    {tasksData.recent_tasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                            Mijoz: <span className="text-slate-300">{task.client_name}</span>
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-md border ${getStatusBadge(
                            task.status
                          )}`}
                        >
                          {task.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-500 text-xs">
                    <KanbanSquare className="w-8 h-8 text-slate-600/30 mx-auto mb-2" />
                    Topshiriqlar ro‘yxati hozircha bo‘sh.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
