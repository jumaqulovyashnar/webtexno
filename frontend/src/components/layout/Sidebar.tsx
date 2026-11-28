'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, KanbanSquare, LayoutDashboard, LogOut, Users, X, Briefcase } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';
import { Avatar, RoleBadge } from '@/components/ui';

const NAV: { href: string; label: string; icon: typeof LayoutDashboard; roles: UserRole[] }[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'employee'] },
  { href: '/clients', label: 'Mijozlar', icon: Briefcase, roles: ['admin', 'manager', 'employee'] },
  { href: '/tasks', label: 'Topshiriqlar', icon: KanbanSquare, roles: ['admin', 'manager', 'employee'] },
  { href: '/users', label: 'Foydalanuvchilar', icon: Users, roles: ['admin'] },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <>
      <div
        className={cn('fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')}
        onClick={onClose}
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-[#0a0f1c] transition-transform duration-200 lg:w-64 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-cyan-400">
              <Building2 className="h-4 w-4 text-white" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">Webtexno</span>
          </Link>
          <button aria-label="Menyuni yopish" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.filter((item) => user && item.roles.includes(user.role)).map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                  active ? 'bg-blue-600/15 text-blue-300 ring-1 ring-blue-500/30' : 'text-slate-400 hover:bg-slate-800/70 hover:text-white',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="border-t border-slate-800 p-3">
            <div className="flex items-center gap-3 rounded-xl bg-slate-900/60 p-3">
              <Avatar name={user.full_name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
                <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                <div className="mt-1">
                  <RoleBadge role={user.role} />
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" /> Chiqish
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
