'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { dashboardApi } from '@/services/api';
import { DashboardSummary, DashboardTasks, TaskStatus, TaskPriority } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  Users2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  KanbanSquare,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Calendar,
  User,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, isAdmin, isManager, isEmployee } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tasksData, setTasksData] = useState<DashboardTasks | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sumRes, tRes] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getTasks(),
      ]);
      setSummary(sumRes);
      setTasksData(tRes);
    } catch (err: any) {
      setError(err.message || 'Ma‘lumotlarni yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'New':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'In Progress':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Completed':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Cancelled':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'Urgent':
        return 'text-rose-400 bg-rose-500/10';
      case 'High':
        return 'text-amber-400 bg-amber-500/10';
      case 'Medium':
        return 'text-blue-400 bg-blue-500/10';
      case 'Low':
        return 'text-slate-400 bg-slate-500/10';
    }
  };

  return (
    <AppLayout title="Boshqaruv paneli (Dashboard)">
      {loading ? (
        <div className="flex items-center justify-center min-h-[350px]">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Top greeting banner */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-blue-900/30 via-slate-900/40 to-slate-900/80 border border-blue-900/40">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Xush kelibsiz, {user?.first_name || user?.email}!
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isAdmin
                  ? "Tizimning to‘liq nazorati: barcha mijozlar, topshiriqlar va xodimlar statistikasi"
                  : isManager
                  ? "O‘zingizga biriktirilgan mijozlar va xodimlarga yo‘naltirilgan topshiriqlar nazorati"
                  : "Sizga biriktirilgan faol topshiriqlar va holatlar"}
              </p>
            </div>
            <Link
              href="/tasks"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-600/30 transition flex items-center gap-2"
            >
              <KanbanSquare className="w-4 h-4" />
              <span>Kanban doskasi</span>
            </Link>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Tasks */}
            <div className="p-5 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Jami topshiriqlar</span>
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <KanbanSquare className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mt-3">
                {summary?.total_tasks || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Barcha holatlardagi topshiriqlar
              </p>
            </div>

            {/* Total Clients */}
            <div className="p-5 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  {isEmployee ? "Mijozlar (ko'rish)" : "Faol mijozlar"}
                </span>
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Users2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mt-3">
                {summary?.total_clients || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {isEmployee ? "Biriktirilgan vazifalar bo‘yicha" : "Korxona mijozlar bazasi"}
              </p>
            </div>

            {/* Completed Tasks */}
            <div className="p-5 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Bajarilgan</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-emerald-400 mt-3">
                {summary?.completed_tasks_count || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Muvaffaqiyatli yakunlangan
              </p>
            </div>

            {/* Overdue Tasks */}
            <div className="p-5 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Muddati o‘tgan</span>
                <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-rose-400 mt-3">
                {summary?.overdue_tasks_count || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Tezkor e‘tibor talab qilinadi
              </p>
            </div>
          </div>

          {/* Visual Breakdown / Diagram Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status breakdown bar */}
            <div className="p-6 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <h3 className="text-sm font-bold text-white mb-4">
                Topshiriqlar holati taqsimoti
              </h3>
              <div className="space-y-3">
                {Object.entries(summary?.tasks_by_status || {}).map(([status, count]) => {
                  const total = summary?.total_tasks || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300 font-medium">{status}</span>
                        <span className="text-slate-400">{count} ta ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            status === 'Completed'
                              ? 'bg-emerald-500'
                              : status === 'In Progress'
                              ? 'bg-amber-500'
                              : status === 'New'
                              ? 'bg-blue-500'
                              : 'bg-slate-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Priority breakdown bar */}
            <div className="p-6 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <h3 className="text-sm font-bold text-white mb-4">
                Muhimlik (Priority) bo‘yicha taqsimot
              </h3>
              <div className="space-y-3">
                {Object.entries(summary?.tasks_by_priority || {}).map(([priority, count]) => {
                  const total = summary?.total_tasks || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={priority}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300 font-medium">{priority}</span>
                        <span className="text-slate-400">{count} ta ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            priority === 'Urgent'
                              ? 'bg-rose-500'
                              : priority === 'High'
                              ? 'bg-amber-500'
                              : priority === 'Medium'
                              ? 'bg-blue-500'
                              : 'bg-slate-500'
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Overdue Tasks List */}
            <div className="p-6 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <h3 className="text-sm font-bold text-white">
                    Muddati o‘tgan topshiriqlar ({tasksData?.overdue_tasks?.length || 0})
                  </h3>
                </div>
                <Link href="/tasks" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
                  Barchasi
                </Link>
              </div>

              {tasksData?.overdue_tasks && tasksData.overdue_tasks.length > 0 ? (
                <div className="space-y-2.5">
                  {tasksData.overdue_tasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-3.5 rounded-xl bg-slate-900/90 border border-rose-500/20 hover:border-rose-500/40 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          Mijoz: {task.client_name} {task.assigned_to_name ? `• Xodim: ${task.assigned_to_name}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-rose-400 px-2 py-0.5 rounded-md bg-rose-500/10">
                        Muddati o‘tgan
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Muddati o‘tgan topshiriqlar mavjud emas.
                </p>
              )}
            </div>

            {/* Recent Tasks List */}
            <div className="p-6 rounded-2xl bg-[#0f172a] border border-slate-800 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-bold text-white">So‘nggi topshiriqlar</h3>
                </div>
                <Link href="/tasks" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
                  Barchasi
                </Link>
              </div>

              {tasksData?.recent_tasks && tasksData.recent_tasks.length > 0 ? (
                <div className="space-y-2.5">
                  {tasksData.recent_tasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800/80 hover:border-slate-700 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          Mijoz: {task.client_name}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-md border ${getStatusColor(
                          task.status
                        )}`}
                      >
                        {task.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Topshiriqlar ro‘yxati bo‘sh.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
