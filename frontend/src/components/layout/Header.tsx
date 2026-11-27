'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Menu, Shield, Briefcase, User as UserIcon, Calendar } from 'lucide-react';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

export function Header({ onMenuClick, title }: HeaderProps) {
  const { user } = useAuth();

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/25">
            <Shield className="w-3 h-3" /> Administrator
          </span>
        );
      case 'manager':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/25">
            <Briefcase className="w-3 h-3" /> Menejer
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/25">
            <UserIcon className="w-3 h-3" /> Xodim (Employee)
          </span>
        );
    }
  };

  const today = new Date().toLocaleDateString('uz-UZ', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="h-16 bg-[#0d121f]/90 backdrop-blur-md border-b border-slate-800/80 sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
          aria-label="Menyu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Date indication */}
        <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400 font-medium px-3 py-1 rounded-lg bg-slate-900/60 border border-slate-800/60">
          <Calendar className="w-3.5 h-3.5 text-blue-400" />
          <span>{today}</span>
        </div>

        {/* Role badge */}
        <div>{getRoleBadge(user?.role)}</div>
      </div>
    </header>
  );
}
