import { create } from 'zustand';
import { User } from '@/types';
import { userApi } from '@/services/api';

interface UserState {
  users: User[];
  isLoading: boolean;
  error: string | null;
  fetchUsers: () => Promise<void>;
  createUser: (data: any) => Promise<User>;
  updateUser: (id: string, data: any) => Promise<User>;
  toggleStatus: (id: string, is_active: boolean) => Promise<User>;
  clearError: () => void;
}

export const useUserStore = create<UserState>((set, get) => ({
  users: [],
  isLoading: false,
  error: null,

  fetchUsers: async () => {
    try {
      set({ isLoading: true, error: null });
      const users = await userApi.listUsers();
      set({ users, isLoading: false });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Foydalanuvchilarni yuklashda xatolik' });
    }
  },

  createUser: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const user = await userApi.createUser(data);
      await get().fetchUsers();
      return user;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Foydalanuvchi yaratishda xatolik' });
      throw err;
    }
  },

  updateUser: async (id, data) => {
    try {
      set({ isLoading: true, error: null });
      const updated = await userApi.updateUser(id, data);
      await get().fetchUsers();
      return updated;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Foydalanuvchini yangilashda xatolik' });
      throw err;
    }
  },

  toggleStatus: async (id, is_active) => {
    try {
      const updated = await userApi.toggleStatus(id, is_active);
      set((state) => ({
        users: state.users.map((u) => (u.id === id ? updated : u)),
      }));
      return updated;
    } catch (err: any) {
      set({ error: err.message || 'Holatni o‘zgartirishda xatolik' });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
