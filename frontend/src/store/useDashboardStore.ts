import { create } from 'zustand';
import { DashboardSummary, DashboardTasks } from '@/types';
import { dashboardApi } from '@/services/api';

interface DashboardState {
  summary: DashboardSummary | null;
  tasksData: DashboardTasks | null;
  isLoading: boolean;
  error: string | null;
  fetchDashboard: () => Promise<void>;
  clearError: () => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  summary: null,
  tasksData: null,
  isLoading: false,
  error: null,

  fetchDashboard: async () => {
    try {
      set({ isLoading: true, error: null });
      const [summary, tasksData] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getTasks(),
      ]);
      set({ summary, tasksData, isLoading: false });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Dashboard ma‘lumotlarini yuklashda xatolik' });
    }
  },

  clearError: () => set({ error: null }),
}));
