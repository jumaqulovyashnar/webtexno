'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/store/auth';
import type { UserRole } from '@/types';
import { PageLoader } from '@/components/ui';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  roles?: UserRole[];
}

/** Himoyalangan sahifalar qobig'i: auth + rol tekshiruvi, sidebar, header. */
export function AppLayout({ children, title, roles }: AppLayoutProps) {
  const { user, status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const forbidden = !!user && !!roles && !roles.includes(user.role);

  useEffect(() => {
    if (status === 'guest') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (forbidden) router.replace('/dashboard');
  }, [status, forbidden, router, pathname]);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (status !== 'authenticated' || !user || forbidden) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b14]">
        <PageLoader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b14]">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        <Header title={title} onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-6 sm:py-6 xl:px-8">{children}</main>
      </div>
    </div>
  );
}
