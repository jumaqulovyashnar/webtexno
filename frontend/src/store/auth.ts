import { create } from 'zustand';
import { authApi, setSessionExpiredHandler, tokens } from '@/lib/api';
import type { RegisterPayload, User } from '@/types';

type AuthStatus = 'loading' | 'authenticated' | 'guest';

interface AuthState {
  user: User | null;
  status: AuthStatus;
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
}

let initStarted = false;

export const useAuth = create<AuthState>((set) => ({
  user: null,
  status: 'loading',

  // Ilova ochilganda bir marta: token bo'lsa /auth/me/, bo'lmasa so'rov yuborilmaydi
  init: async () => {
    if (initStarted) return;
    initStarted = true;
    setSessionExpiredHandler(() => set({ user: null, status: 'guest' }));
    tokens.purgeLegacy();
    if (!tokens.access && !tokens.refresh) {
      set({ status: 'guest' });
      return;
    }
    try {
      const user = await authApi.me();
      set({ user, status: 'authenticated' });
    } catch {
      tokens.clear();
      set({ user: null, status: 'guest' });
    }
  },

  login: async (email, password) => {
    const res = await authApi.login(email, password);
    tokens.set(res.access, res.refresh);
    set({ user: res.user, status: 'authenticated' });
    return res.user;
  },

  register: async (payload) => {
    const res = await authApi.register(payload);
    tokens.set(res.access, res.refresh);
    set({ user: res.user, status: 'authenticated' });
    return res.user;
  },

  logout: async () => {
    const refresh = tokens.refresh;
    try {
      if (refresh) await authApi.logout(refresh);
    } catch {
      // Token allaqachon yaroqsiz bo'lsa ham foydalanuvchi chiqariladi
    } finally {
      localStorage.clear(); // chiqishda localStorage butunlay tozalanadi
      set({ user: null, status: 'guest' });
    }
  },
}));
