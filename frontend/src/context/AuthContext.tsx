'use client';

import React, { createContext, useContext, useEffect } from 'react';
import { User } from '@/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, pass: string) => Promise<void>;
  register: (params: { email: string; password: string; first_name?: string; last_name?: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isManager: boolean;
  isEmployee: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading, error, login: storeLogin, register: storeRegister, logout: storeLogout, initAuth } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const login = async (email: string, pass: string) => {
    await storeLogin(email, pass);
    router.push('/dashboard');
  };

  const register = async (params: { email: string; password: string; first_name?: string; last_name?: string; phone?: string }) => {
    await storeRegister(params);
    router.push('/dashboard');
  };

  const logout = async () => {
    await storeLogout();
    router.push('/login');
  };

  const refreshUser = async () => {
    await initAuth();
  };

  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';
  const isEmployee = user?.role === 'employee';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: isLoading,
        error,
        login,
        register,
        logout,
        isAdmin,
        isManager,
        isEmployee,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
