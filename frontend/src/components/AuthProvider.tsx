'use client';

import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/store/auth';
import { Toaster } from '@/components/ui/Toaster';

/** Ilova bo'yicha bitta marta sessiyani tiklaydi (/auth/me/). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const init = useAuth((s) => s.init);
  useEffect(() => {
    init();
  }, [init]);
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}
