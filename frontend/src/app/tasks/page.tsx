'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppLayout } from '@/components/layout/AppLayout';
import { useTaskStore } from '@/store/useTaskStore';
import { clientApi, userApi } from '@/services/api';
import { taskFormSchema, TaskFormInput, commentFormSchema, CommentFormInput } from '@/lib/validations';
import {
  Task,
  TaskStatus,
  TaskPriority,
  Client,
  User,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  KanbanSquare,
  ListFilter,
  Plus,
  Search,
  Calendar,
  AlertTriangle,
  Building,
  MessageSquare,
  Send,
  Trash2,
  X,
  AlertCircle,
  Edit2,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react';

const KANBAN_COLUMNS: { id: TaskStatus; label: string; color: string; border: string; bg: string }[] = [
  {
    id: 'New',
    label: 'Yangi',
    color: 'text-blue-400',
    border: 'border-blue-500/20',
    bg: 'bg-blue-500/5',
  },
  {
    id: 'In Progress',
    label: 'Jarayonda',
    color: 'text-amber-400',
    border: 'border-amber-500/20',
    bg: 'bg-amber-500/5',
  },
  {
    id: 'Completed',
    label: 'Bajarildi',
    color: 'text-emerald-400',
    border: 'border-emerald-500/20',
    bg: 'bg-emerald-500/5',
  },
  {
    id: 'Cancelled',
    label: 'Bekor qilindi',
    color: 'text-slate-400',
    border: 'border-slate-500/20',
    bg: 'bg-slate-500/5',
  },
];

export default function TasksPage() {
  const { user, isAdmin, isManager } = useAuth();
  const {
    tasks,
    viewMode,
    search,
    statusFilter,
    priorityFilter,
    assignedFilter,
    clientFilter,
    isLoading,
    error,
    selectedTask,
    comments,
    isCommentsLoading,
    setViewMode,
    setSearch,
    setStatusFilter,
    setPriorityFilter,
    setAssignedFilter,
    setClientFilter,
    resetFilters,
    setSelectedTask,
    fetchTasks,
    updateStatus,
    createTask,
    updateTask,
    deleteTask,
    fetchComments,
    createComment,
    deleteComment,
  } = useTaskStore();

  const [clients, setClients] = useState<Client[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Details Modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // React Hook Form for Task
  const {
    register: registerTask,
    handleSubmit: handleTaskSubmit,
    reset: resetTaskForm,
    formState: { errors: taskErrors, isSubmitting: isTaskSubmitting },
  } = useForm<TaskFormInput>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      client_id: '',
      assigned_to_id: null,
      priority: 'Medium',
      due_date: null,
    },
  });

  // React Hook Form for Comment
  const {
    register: registerComment,
    handleSubmit: handleCommentSubmit,
    reset: resetCommentForm,
  } = useForm<CommentFormInput>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: {
      comment: '',
    },
  });

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks, statusFilter, priorityFilter, assignedFilter, clientFilter]);

  useEffect(() => {
    const fetchAux = async () => {
      try {
        const clientRes = await clientApi.listClients({ limit: 100 });
        setClients(clientRes.items);
        if (isAdmin) {
          const uRes = await userApi.listUsers();
          setUsersList(uRes.filter((u) => u.is_active));
        }
      } catch (e) {
        // ignore
      }
    };
    fetchAux();
  }, [isAdmin]);

  const handleOpenCreate = () => {
    setEditingTask(null);
    resetTaskForm({
      title: '',
      description: '',
      client_id: clients.length > 0 ? clients[0].id : '',
      assigned_to_id: user?.id || null,
      priority: 'Medium',
      due_date: null,
    });
    setTaskModalOpen(true);
  };

  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    resetTaskForm({
      title: task.title,
      description: task.description || '',
      client_id: task.client_id,
      assigned_to_id: task.assigned_to_id || null,
      priority: task.priority,
      due_date: task.due_date ? task.due_date.substring(0, 16) : null,
    });
    setTaskModalOpen(true);
  };

  const onTaskSubmit = async (data: TaskFormInput) => {
    try {
      const payload: any = {
        title: data.title.trim(),
        description: data.description?.trim() || '',
        client_id: data.client_id,
        assigned_to_id: data.assigned_to_id || null,
        priority: data.priority,
        due_date: data.due_date ? new Date(data.due_date).toISOString() : null,
      };

      if (editingTask) {
        await updateTask(editingTask.id, payload);
      } else {
        await createTask(payload);
      }
      setTaskModalOpen(false);
    } catch {
      // error handled in store
    }
  };

  const handleOpenDetails = async (task: Task) => {
    setSelectedTask(task);
    setDetailModalOpen(true);
    resetCommentForm();
    await fetchComments(task.id);
  };

  const onCommentSubmit = async (data: CommentFormInput) => {
    if (!selectedTask) return;
    try {
      await createComment(selectedTask.id, data.comment);
      resetCommentForm();
    } catch {
      // error handled in store
    }
  };

  const handleDeleteTask = async (taskId: string, title: string) => {
    if (!confirm(`"${title}" topshiriqni o‘chirishni xohlaysizmi?`)) return;
    try {
      await deleteTask(taskId);
      if (detailModalOpen && selectedTask?.id === taskId) {
        setDetailModalOpen(false);
      }
    } catch (err: any) {
      alert(err.message || 'O‘chirishda xatolik');
    }
  };

  const canCreate = isAdmin || isManager;

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'Urgent':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      case 'High':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Medium':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'Low':
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <AppLayout title="Topshiriqlar va Kanban doskasi">
      <div className="space-y-6">
        {/* Actions & Filters Header */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  fetchTasks();
                }}
                placeholder="Qidiruv: topshiriq nomi, tavsif..."
                className="w-full bg-[#0f172a] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            {/* View Mode Toggle & Add Button */}
            <div className="flex items-center gap-2.5">
              <div className="flex items-center bg-[#0f172a] border border-slate-800 rounded-xl p-1">
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    viewMode === 'kanban'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Kanban doska ko‘rinishi"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kanban</span>
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                    viewMode === 'table'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Jadval ko‘rinishi"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Jadval</span>
                </button>
              </div>

              {canCreate && (
                <button
                  onClick={handleOpenCreate}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-600/30 transition flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Topshiriq yaratish</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter selectors row */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/60">
            <span className="text-xs text-slate-500 flex items-center gap-1 mr-1">
              <ListFilter className="w-3.5 h-3.5" /> Filtrlar:
            </span>

            {/* Priority filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-[#0f172a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            >
              <option value="">Barcha muhimliklar</option>
              <option value="Urgent">Shoshilinch (Urgent)</option>
              <option value="High">Yuqori (High)</option>
              <option value="Medium">O‘rtacha (Medium)</option>
              <option value="Low">Past (Low)</option>
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#0f172a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            >
              <option value="">Barcha holatlar</option>
              <option value="New">Yangi (New)</option>
              <option value="In Progress">Jarayonda (In Progress)</option>
              <option value="Completed">Bajarildi (Completed)</option>
              <option value="Cancelled">Bekor qilindi (Cancelled)</option>
            </select>

            {/* Client filter */}
            {clients.length > 0 && (
              <select
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                className="bg-[#0f172a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500 max-w-[180px] truncate"
              >
                <option value="">Barcha mijozlar</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                  </option>
                ))}
              </select>
            )}

            {(priorityFilter || statusFilter || clientFilter || search) && (
              <button
                onClick={resetFilters}
                className="text-xs text-rose-400 hover:text-rose-300 ml-2"
              >
                Filtrlarni tozalash
              </button>
            )}
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading state */}
        {isLoading && tasks.length === 0 && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* View 1: KANBAN BOARD */}
        {viewMode === 'kanban' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {KANBAN_COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.id);
              return (
                <div
                  key={col.id}
                  className={`rounded-2xl border ${col.border} ${col.bg} p-3.5 min-h-[500px] flex flex-col`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <h3 className={`text-xs font-bold uppercase tracking-wider ${col.color}`}>
                        {col.label}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-300">
                        {colTasks.length}
                      </span>
                    </div>
                  </div>

                  {/* Task Cards in Column */}
                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[70vh]">
                    {colTasks.length === 0 ? (
                      <div className="h-32 flex items-center justify-center border-2 border-dashed border-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500">Topshiriq yo‘q</span>
                      </div>
                    ) : (
                      colTasks.map((task) => (
                        <div
                          key={task.id}
                          className="bg-[#0f172a] hover:bg-[#131d36] border border-slate-800/90 hover:border-slate-700 rounded-xl p-3.5 shadow-md transition-all duration-200 cursor-pointer group"
                          onClick={() => handleOpenDetails(task)}
                        >
                          {/* Priority and Overdue indicators */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getPriorityBadge(
                                task.priority
                              )}`}
                            >
                              {task.priority}
                            </span>
                            {task.is_overdue && (
                              <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Overdue
                              </span>
                            )}
                          </div>

                          {/* Title */}
                          <h4 className="text-xs font-semibold text-white group-hover:text-blue-400 transition mb-1.5 line-clamp-2">
                            {task.title}
                          </h4>

                          {/* Client */}
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-2 truncate">
                            <Building className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate">{task.client_name}</span>
                          </div>

                          {/* Footer with assignee, date and comment count */}
                          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                            <div className="flex items-center gap-1.5 truncate max-w-[120px]">
                              <div className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 text-[9px] flex items-center justify-center font-bold">
                                {task.assigned_to_name ? task.assigned_to_name[0] : '—'}
                              </div>
                              <span className="truncate">{task.assigned_to_name || 'Biriktirilmagan'}</span>
                            </div>

                            <div className="flex items-center gap-2.5">
                              {task.comments_count > 0 && (
                                <span className="flex items-center gap-1 text-slate-400 text-[10px]">
                                  <MessageSquare className="w-3 h-3" />
                                  {task.comments_count}
                                </span>
                              )}
                              {task.due_date && (
                                <span
                                  className={`flex items-center gap-1 text-[10px] ${
                                    task.is_overdue ? 'text-rose-400 font-semibold' : 'text-slate-400'
                                  }`}
                                >
                                  <Calendar className="w-3 h-3" />
                                  {new Date(task.due_date).toLocaleDateString('uz-UZ', {
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Fast Move Buttons */}
                          <div
                            className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] text-slate-500">Holat:</span>
                            <div className="flex items-center gap-1">
                              {col.id !== 'New' && (
                                <button
                                  onClick={() => updateStatus(task.id, 'New')}
                                  title="Yangi holatiga o‘tkazish"
                                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-blue-300"
                                >
                                  Yangi
                                </button>
                              )}
                              {col.id !== 'In Progress' && (
                                <button
                                  onClick={() => updateStatus(task.id, 'In Progress')}
                                  title="Jarayonda holatiga o‘tkazish"
                                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-amber-300"
                                >
                                  Jarayon
                                </button>
                              )}
                              {col.id !== 'Completed' && (
                                <button
                                  onClick={() => updateStatus(task.id, 'Completed')}
                                  title="Bajarildi holatiga o‘tkazish"
                                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-emerald-300"
                                >
                                  Tugatish
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* View 2: TABLE VIEW */}
        {viewMode === 'table' && (
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3.5 px-4 sm:px-6">Topshiriq nomi</th>
                    <th className="py-3.5 px-4">Mijoz</th>
                    <th className="py-3.5 px-4">Xodim</th>
                    <th className="py-3.5 px-4">Holat</th>
                    <th className="py-3.5 px-4">Muhimlik</th>
                    <th className="py-3.5 px-4">Muddati</th>
                    <th className="py-3.5 px-4 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-xs">
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">
                        Topshiriqlar topilmadi.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task) => (
                      <tr
                        key={task.id}
                        className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                        onClick={() => handleOpenDetails(task)}
                      >
                        <td className="py-3.5 px-4 sm:px-6">
                          <div className="font-semibold text-white hover:text-blue-400 transition">
                            {task.title}
                          </div>
                          {task.description && (
                            <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300">{task.client_name}</td>
                        <td className="py-3.5 px-4 text-slate-300">
                          {task.assigned_to_name || '—'}
                        </td>
                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={task.status}
                            onChange={(e) => updateStatus(task.id, e.target.value as TaskStatus)}
                            className="bg-[#090d16] border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                          >
                            <option value="New">Yangi</option>
                            <option value="In Progress">Jarayonda</option>
                            <option value="Completed">Bajarildi</option>
                            <option value="Cancelled">Bekor qilindi</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getPriorityBadge(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {task.due_date ? (
                            <span
                              className={`text-xs ${
                                task.is_overdue ? 'text-rose-400 font-bold' : 'text-slate-300'
                              }`}
                            >
                              {new Date(task.due_date).toLocaleDateString('uz-UZ')}
                            </span>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right space-x-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(isAdmin || (isManager && task.created_by_id === user?.id)) && (
                            <>
                              <button
                                onClick={() => handleOpenEdit(task)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10"
                                title="Tahrirlash"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteTask(task.id, task.title)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                                title="O‘chirish"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Task Create / Edit Modal */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">
                {editingTask ? 'Topshiriqni tahrirlash' : 'Yangi topshiriq yaratish'}
              </h3>
              <button
                onClick={() => setTaskModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="m-6 mb-0 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleTaskSubmit(onTaskSubmit)} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Topshiriq sarlavhasi *
                </label>
                <input
                  type="text"
                  {...registerTask('title')}
                  placeholder="Masalan: Sayt dizaynini tasdiqlash"
                  className={`w-full bg-[#090d16] border ${
                    taskErrors.title ? 'border-rose-500' : 'border-slate-700'
                  } rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500`}
                />
                {taskErrors.title && (
                  <p className="text-[11px] text-rose-400 mt-1">{taskErrors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Mijozni tanlang *
                </label>
                <select
                  {...registerTask('client_id')}
                  className={`w-full bg-[#090d16] border ${
                    taskErrors.client_id ? 'border-rose-500' : 'border-slate-700'
                  } rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500`}
                >
                  <option value="">Tanlang...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} {c.company_name ? `(${c.company_name})` : ''}
                    </option>
                  ))}
                </select>
                {taskErrors.client_id && (
                  <p className="text-[11px] text-rose-400 mt-1">{taskErrors.client_id.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Mas‘ul xodim
                  </label>
                  <select
                    {...registerTask('assigned_to_id')}
                    className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Biriktirilmagan</option>
                    {usersList.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.first_name || u.email} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Muhimlik darajasi
                  </label>
                  <select
                    {...registerTask('priority')}
                    className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Low">Past (Low)</option>
                    <option value="Medium">O‘rtacha (Medium)</option>
                    <option value="High">Yuqori (High)</option>
                    <option value="Urgent">Shoshilinch (Urgent)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Tugash muddati (Due Date)
                </label>
                <input
                  type="datetime-local"
                  {...registerTask('due_date')}
                  className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Batafsil tavsif
                </label>
                <textarea
                  rows={3}
                  {...registerTask('description')}
                  placeholder="Vazifa tafsilotlari..."
                  className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isTaskSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-600/30 transition"
                >
                  {isTaskSubmitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Details & Comments Drawer / Modal */}
      {detailModalOpen && selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getPriorityBadge(
                    selectedTask.priority
                  )}`}
                >
                  {selectedTask.priority}
                </span>
                <span className="text-xs text-slate-400">• Mijoz: {selectedTask.client_name}</span>
              </div>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div>
                <h2 className="text-base font-bold text-white mb-2">{selectedTask.title}</h2>
                <p className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {selectedTask.description || 'Tavsif berilmagan.'}
                </p>
              </div>

              {/* Status and metadata grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#090d16] border border-slate-800/80 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Holat:
                  </span>
                  <select
                    value={selectedTask.status}
                    onChange={(e) => updateStatus(selectedTask.id, e.target.value as TaskStatus)}
                    className="bg-[#0f172a] border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                  >
                    <option value="New">Yangi</option>
                    <option value="In Progress">Jarayonda</option>
                    <option value="Completed">Bajarildi</option>
                    <option value="Cancelled">Bekor qilindi</option>
                  </select>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Mas‘ul xodim:
                  </span>
                  <span className="text-white font-medium">
                    {selectedTask.assigned_to_name || 'Biriktirilmagan'}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Tugash muddati:
                  </span>
                  <span
                    className={
                      selectedTask.is_overdue
                        ? 'text-rose-400 font-bold'
                        : 'text-slate-300 font-medium'
                    }
                  >
                    {selectedTask.due_date
                      ? new Date(selectedTask.due_date).toLocaleString('uz-UZ')
                      : 'Belgilanmagan'}
                  </span>
                </div>
              </div>

              {/* Comments Section */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Izohlar ({comments.length})
                  </h3>
                </div>

                {/* Comments List */}
                <div className="space-y-3 mb-4">
                  {isCommentsLoading ? (
                    <div className="text-center py-4 text-xs text-slate-500">
                      Izohlar yuklanmoqda...
                    </div>
                  ) : comments.length === 0 ? (
                    <div className="text-center py-4 text-xs text-slate-500">
                      Hali hech qanday izoh qoldirilmagan.
                    </div>
                  ) : (
                    comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">
                              {comment.user_name}
                            </span>
                            <span className="text-[10px] text-blue-400 font-medium capitalize">
                              ({comment.user_role})
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {new Date(comment.created_at).toLocaleTimeString('uz-UZ', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-slate-300 whitespace-pre-wrap">{comment.comment}</p>
                        </div>

                        {/* Delete comment (Faqat muallif) */}
                        {comment.user_id === user?.id && (
                          <button
                            onClick={() => deleteComment(comment.id)}
                            title="O‘chirish (faqat muallif)"
                            className="p-1 rounded text-slate-500 hover:text-rose-400 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* New Comment Input with React Hook Form + Zod */}
                <form onSubmit={handleCommentSubmit(onCommentSubmit)} className="flex gap-2">
                  <input
                    type="text"
                    {...registerComment('comment')}
                    placeholder="Izoh yozing..."
                    className="flex-1 bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Yuborish</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
