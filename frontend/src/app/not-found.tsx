import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#070b14] px-4 text-center">
      <p className="text-5xl font-extrabold text-blue-400">404</p>
      <h1 className="text-lg font-bold text-white">Sahifa topilmadi</h1>
      <Link href="/dashboard" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
        Dashboardga qaytish
      </Link>
    </div>
  );
}
