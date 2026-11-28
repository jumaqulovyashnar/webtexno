'use client';

import React from 'react';
import Link from 'next/link';
import {
  Building2,
  KanbanSquare,
  Users2,
  BarChart3,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* 2D & 3D Ambient Animated Background Elements */}
      <div className="absolute inset-0 bg-grid-pattern pointer-events-none opacity-60 z-0" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-radial-hero pointer-events-none blur-3xl z-0" />

      {/* Animated 3D Floating Orbs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/15 rounded-full blur-[100px] pointer-events-none animate-pulse-glow z-0" />
      <div className="absolute top-1/3 -right-32 w-96 h-96 bg-indigo-600/15 rounded-full blur-[110px] pointer-events-none animate-float-reverse z-0" />
      <div className="absolute bottom-10 left-1/4 w-80 h-80 bg-cyan-500/10 rounded-full blur-[90px] pointer-events-none animate-float-slow z-0" />

      {/* Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0c1220]/75 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo with round circular badge */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 p-0.5 shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full rounded-full bg-[#070b14] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-400 group-hover:text-white transition-colors" />
              </div>
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-white block">
                Webtexno
              </span>
            </div>
          </Link>

          {/* Navigation & CTA */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/login"
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-xl transition"
            >
              Kirish
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl shadow-lg shadow-blue-600/30 transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <span>Boshlash</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero & Content */}
      <main className="flex-1 relative z-10 flex flex-col justify-center">
        {/* Hero Section */}
        <section className="pt-20 pb-16 sm:pt-28 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-400 text-xs font-semibold mb-6 animate-pulse-glow">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Korxona biznes jarayonlarini avtomatlashtirish platformasi</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.15]">
            Mijozlar va topshiriqlarni boshqarishda{' '}
            <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-400 bg-clip-text text-transparent">
              yangi avlod
            </span>
          </h1>

          <p className="mt-6 text-sm sm:text-base text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
            Webtexno korxona xodimlari faoliyati, mijozlar bazasi va topshiriqlarni
            zamonaviy interaktiv Kanban, tezkor analitika hamda qat’iy rolli ruxsatlar bilan bitta markazda birlashtiradi.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/login"
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-xl shadow-blue-600/30 transition flex items-center gap-2 active:scale-95"
            >
              <span>Tizimga kirish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/register"
              className="px-6 py-3 bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-xl border border-slate-700/80 transition"
            >
              Yangi hisob yaratish
            </Link>
          </div>

          {/* Core Feature Highlights */}
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto text-left">
            <div className="p-6 rounded-2xl bg-[#0c1220]/90 border border-slate-800/80 shadow-xl hover:border-slate-700 transition">
              <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-5">
                <KanbanSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Interaktiv Kanban doskasi</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Yangi, Jarayonda, Bajarildi va Bekor qilindi holatlari bo‘yicha topshiriqlarni tezkor boshqarish va nazorat qilish.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0c1220]/90 border border-slate-800/80 shadow-xl hover:border-slate-700 transition">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5">
                <Users2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Mijozlar hisobi</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Mijozlar bilan bog‘lanish, qidiruv, saralash va ularga biriktirilgan barcha topshiriqlar tarixi.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#0c1220]/90 border border-slate-800/80 shadow-xl hover:border-slate-700 transition">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-5">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Rolga asoslangan analitika</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Admin, Manager va Employee rollari uchun maxsus ko‘rsatkichlar, muddati o‘tgan topshiriqlar tahlili.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 px-4 text-center text-xs text-slate-500 relative z-10">
        <p>© 2026 Webtexno. Barcha huquqlar himoyalangan.</p>
      </footer>
    </div>
  );
}
