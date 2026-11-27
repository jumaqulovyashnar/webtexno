import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
  title: 'Webtexno Mini CRM',
  description: 'Korxona xodimlari, mijozlari va topshiriqlarini boshqarish tizimi',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="bg-[#090d16] text-slate-100 antialiased selection:bg-blue-600 selection:text-white"
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
