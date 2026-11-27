import { create } from 'zustand';
import { User } from '@/types';
import { authApi } from '@/services/api';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  initAuth: () => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  register: (params: { email: string; password: string; first_name?: string; last_name?: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,

  initAuth: async () => {
    // Agar foydalanuvchi tizimga kirmagan (token yo'q) bo'lsa, /auth/me/ ga ortiqcha 401 so'rov yubormaymiz
    if (typeof window === 'undefined') {
      set({ isLoading: false });
      return;
    }

    const token = localStorage.getItem('access_token');
    if (!token) {
      set({ user: null, isLoading: false, error: null });
      return;
    }

    try {
      set({ isLoading: true, error: null });
      const cached = authApi.getCurrentUser();
      if (cached) {
        set({ user: cached });
      }
      const me = await authApi.getMe();
      set({ user: me, isLoading: false });
    } catch {
      authApi.clearTokens();
      set({ user: null, isLoading: false });
    }
  },

  login: async (email, pass) => {
    try {
      set({ isLoading: true, error: null });
      const res = await authApi.login(email, pass);
      set({ user: res.user, isLoading: false, error: null });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Kirishda xatolik yuz berdi' });
      throw err;
    }
  },

  register: async (params) => {
    try {
      set({ isLoading: true, error: null });
      const res = await authApi.register(params);
      set({ user: res.user, isLoading: false, error: null });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Ro‘yxatdan o‘tishda xatolik yuz berdi' });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      set({ user: null, error: null, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
