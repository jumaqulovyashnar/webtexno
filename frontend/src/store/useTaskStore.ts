import { create } from 'zustand';
import { Task, TaskComment, TaskStatus, TaskPriority } from '@/types';
import { taskApi } from '@/services/api';

interface TaskState {
  tasks: Task[];
  viewMode: 'kanban' | 'table';
  search: string;
  statusFilter: string;
  priorityFilter: string;
  assignedFilter: string;
  clientFilter: string;
  isLoading: boolean;
  error: string | null;

  // Selected task & Comments
  selectedTask: Task | null;
  comments: TaskComment[];
  isCommentsLoading: boolean;

  setViewMode: (mode: 'kanban' | 'table') => void;
  setSearch: (search: string) => void;
  setStatusFilter: (status: string) => void;
  setPriorityFilter: (priority: string) => void;
  setAssignedFilter: (assigned: string) => void;
  setClientFilter: (client: string) => void;
  resetFilters: () => void;

  setSelectedTask: (task: Task | null) => void;

  fetchTasks: () => Promise<void>;
  updateStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  createTask: (data: any) => Promise<Task>;
  updateTask: (id: string, data: any) => Promise<Task>;
  deleteTask: (id: string) => Promise<void>;

  fetchComments: (taskId: string) => Promise<void>;
  createComment: (taskId: string, comment: string) => Promise<TaskComment>;
  deleteComment: (commentId: string) => Promise<void>;
  clearError: () => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  viewMode: 'kanban',
  search: '',
  statusFilter: '',
  priorityFilter: '',
  assignedFilter: '',
  clientFilter: '',
  isLoading: false,
  error: null,

  selectedTask: null,
  comments: [],
  isCommentsLoading: false,

  setViewMode: (mode) => set({ viewMode: mode }),
  setSearch: (search) => set({ search }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setPriorityFilter: (priorityFilter) => set({ priorityFilter }),
  setAssignedFilter: (assignedFilter) => set({ assignedFilter }),
  setClientFilter: (clientFilter) => set({ clientFilter }),
  resetFilters: () => set({ search: '', statusFilter: '', priorityFilter: '', assignedFilter: '', clientFilter: '' }),

  setSelectedTask: (task) => set({ selectedTask: task }),

  fetchTasks: async () => {
    const { search, statusFilter, priorityFilter, assignedFilter, clientFilter } = get();
    try {
      set({ isLoading: true, error: null });
      const res = await taskApi.listTasks({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        assigned_to: assignedFilter || undefined,
        client: clientFilter || undefined,
        limit: 200,
      });
      set({ tasks: res.items, isLoading: false });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Topshiriqlarni yuklashda xatolik' });
    }
  },

  updateStatus: async (taskId, status) => {
    try {
      const updated = await taskApi.updateStatus(taskId, status);
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? updated : t)),
        selectedTask: state.selectedTask?.id === taskId ? updated : state.selectedTask,
      }));
    } catch (err: any) {
      set({ error: err.message || 'Holatni o‘zgartirishda xatolik' });
      throw err;
    }
  },

  createTask: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const newTask = await taskApi.createTask(data);
      await get().fetchTasks();
      return newTask;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Topshiriq yaratishda xatolik' });
      throw err;
    }
  },

  updateTask: async (id, data) => {
    try {
      set({ isLoading: true, error: null });
      const updated = await taskApi.updateTask(id, data);
      await get().fetchTasks();
      return updated;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Topshiriqni tahrirlashda xatolik' });
      throw err;
    }
  },

  deleteTask: async (id) => {
    try {
      set({ isLoading: true, error: null });
      await taskApi.deleteTask(id);
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
        selectedTask: state.selectedTask?.id === id ? null : state.selectedTask,
        isLoading: false,
      }));
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Topshiriqni o‘chirishda xatolik' });
      throw err;
    }
  },

  fetchComments: async (taskId) => {
    try {
      set({ isCommentsLoading: true });
      const comments = await taskApi.listComments(taskId);
      set({ comments, isCommentsLoading: false });
    } catch (err: any) {
      set({ isCommentsLoading: false, error: err.message });
    }
  },

  createComment: async (taskId, comment) => {
    try {
      const newComment = await taskApi.createComment(taskId, comment);
      set((state) => ({
        comments: [...state.comments, newComment],
        tasks: state.tasks.map((t) =>
          t.id === taskId ? { ...t, comments_count: t.comments_count + 1 } : t
        ),
      }));
      return newComment;
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  deleteComment: async (commentId) => {
    try {
      await taskApi.deleteComment(commentId);
      const taskId = get().selectedTask?.id;
      set((state) => ({
        comments: state.comments.filter((c) => c.id !== commentId),
        tasks: taskId
          ? state.tasks.map((t) =>
              t.id === taskId ? { ...t, comments_count: Math.max(0, t.comments_count - 1) } : t
            )
          : state.tasks,
      }));
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
