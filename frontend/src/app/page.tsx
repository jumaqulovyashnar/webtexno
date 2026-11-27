import React from 'react';
import Link from 'next/link';
import {
  Building2,
  KanbanSquare,
  Users2,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  BarChart3,
  Lock,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0d1322]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white block">
                Webtexno
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 block -mt-1">
                Mini CRM
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-xl transition"
            >
              Kirish
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-md shadow-blue-600/30 transition flex items-center gap-2"
            >
              Boshlash
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-8">
            <ShieldCheck className="w-4 h-4" />
            <span>Korxona resurslarini xavfsiz boshqarish</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight sm:leading-tight">
            Mijozlar va topshiriqlarni boshqarishning zamonaviy yechimi
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
            Webtexno Mini CRM korxona xodimlari faoliyati, mijozlar bazasi va
            loyihaviy vazifalarni interaktiv Kanban va qulay analitika orqali
            bitta tizimda birlashtiradi.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/dashboard"
              className="px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/30 transition flex items-center gap-2"
            >
              Tizimga kirish
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register"
              className="px-7 py-3.5 bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 text-sm font-semibold rounded-xl border border-slate-700 transition"
            >
              Yangi hisob yaratish
            </Link>
          </div>

          {/* Quick Stats Grid */}
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto text-left">
            <div className="p-6 rounded-2xl bg-[#0f172a]/90 border border-slate-800/80 shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-5">
                <KanbanSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Interaktiv Kanban doskasi</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                New, In Progress, Completed va Cancelled holatlari bo‘yicha topshiriqlarni tezkor boshqarish va nazorat qilish.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0f172a]/90 border border-slate-800/80 shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5">
                <Users2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Mijozlar hisobi</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Mijozlar bilan bog‘lanish, qidiruv, saralash va ularga biriktirilgan barcha topshiriqlar tarixi.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0f172a]/90 border border-slate-800/80 shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-5">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Rolga asoslangan analitika</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Admin, Manager va Employee rollari uchun maxsus ko‘rsatkichlar, muddati o‘tgan topshiriqlar tahlili.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 px-4 text-center text-xs text-slate-500">
        <p>© 2026 Webtexno X/K. Barcha huquqlar himoyalangan.</p>
      </footer>
    </div>
  );
}
