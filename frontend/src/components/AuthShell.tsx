'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { useAuth } from '@/store/auth';

/**
 * Login / Register sahifalari qobig'i.
 * Foydalanuvchi kirgan (yoki endigina kirgan) bo'lsa — ?next= yoki /dashboard ga yo'naltiriladi.
 */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  const status = useAuth((s) => s.status);
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') router.replace(nextPath());
  }, [status, router]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#070b14] px-4 py-10">
      <div className="pointer-events-none absolute left-1/2 top-1/4 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-3xl" />
      <div className="relative z-10 w-full max-w-[460px]">
        <Link href="/" className="mx-auto mb-6 flex w-fit items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-cyan-400">
            <Building2 className="h-5 w-5 text-white" />
          </span>
          <span className="text-xl font-extrabold text-white">Webtexno</span>
        </Link>
        <div className="card p-5 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>
          </div>
          {children}
        </div>
        <p className="mt-5 text-center text-sm text-slate-400">{footer}</p>
      </div>
    </div>
  );
}

/** ?next=/tasks kabi xavfsiz ichki yo'nalish */
export function nextPath(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
}
