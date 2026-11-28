'use client';

import { Menu } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { Avatar } from '@/components/ui';
import { ROLE_LABEL } from '@/lib/utils';

export function Header({ title, onMenu }: { title: string; onMenu: () => void }) {
  const user = useAuth((s) => s.user);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-800 bg-[#070b14]/85 px-3 backdrop-blur-xl sm:px-6 xl:px-8">
      <button aria-label="Menyuni ochish" onClick={onMenu} className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden">
        <Menu className="h-5 w-5" />
      </button>
      <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-300 sm:text-base">{title}</p>
      {user && (
        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight text-white">{user.full_name}</p>
            <p className="text-[11px] text-slate-500">{ROLE_LABEL[user.role]}</p>
          </div>
          <Avatar name={user.full_name} />
        </div>
      )}
    </header>
  );
}
