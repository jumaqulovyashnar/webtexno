'use client';

import React, { useState } from 'react';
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
  Layers,
  Sparkles,
  Zap,
  Clock,
  ChevronRight,
  Database,
  Calendar,
  AlertTriangle,
  Building,
  Check,
  Flame,
} from 'lucide-react';

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<'kanban' | 'dashboard' | 'clients'>('kanban');

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* 2D & 3D Ambient Animated Background Elements */}
      <div className="absolute inset-0 bg-grid-pattern pointer-events-none opacity-60 z-0" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-radial-hero pointer-events-none blur-3xl z-0" />
      
      {/* Animated 3D Floating Orbs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/15 rounded-full blur-[100px] pointer-events-none animate-pulse-glow z-0" />
      <div className="absolute top-1/3 -right-32 w-96 h-96 bg-indigo-600/15 rounded-full blur-[110px] pointer-events-none animate-float-reverse z-0" />
      <div className="absolute bottom-10 left-1/4 w-80 h-80 bg-cyan-500/10 rounded-full blur-[90px] pointer-events-none animate-float-slow z-0" />

      {/* Floating 3D Geometric Badges */}
      <div className="hidden lg:flex absolute top-36 left-12 z-10 p-3 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-xl items-center gap-3 animate-float-slow">
        <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
          <Zap className="w-4 h-4" />
        </div>
        <div>
          <p className="text-[11px] font-bold text-white">Interaktiv Kanban</p>
          <p className="text-[10px] text-slate-400">Topshiriqlar oqimi va nazorati</p>
        </div>
      </div>

      <div className="hidden lg:flex absolute top-48 right-12 z-10 p-3 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-xl items-center gap-3 animate-float-reverse">
        <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <p className="text-[11px] font-bold text-white">Rolli boshqaruv</p>
          <p className="text-[10px] text-slate-400">Admin, Menejer va Xodim huquqlari</p>
        </div>
      </div>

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
      <main className="flex-1 relative z-10">
        {/* Hero Section */}
        <section className="pt-16 pb-12 sm:pt-24 sm:pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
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

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/dashboard"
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

          {/* Interactive Screen Preview Tabs */}
          <div className="mt-16 max-w-5xl mx-auto">
            <div className="flex items-center justify-center gap-2 mb-6">
              <button
                onClick={() => setActiveTab('kanban')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'kanban'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <KanbanSquare className="w-3.5 h-3.5" />
                <span>1. Kanban doskasi</span>
              </button>

              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>2. Analitika & Dashboard</span>
              </button>

              <button
                onClick={() => setActiveTab('clients')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'clients'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Users2 className="w-3.5 h-3.5" />
                <span>3. Mijozlar CRM bazasi</span>
              </button>
            </div>

            {/* 3D PERSPECTIVE PRODUCT SCREEN SHOWCASE */}
            <div className="perspective-1200 text-left">
              <div className="screen-preview-3d rounded-2xl bg-[#0c1220] border border-slate-700/80 p-4 sm:p-6 overflow-hidden">
                {/* Mock Window Top Bar */}
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                    <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                    <span className="text-xs font-mono text-slate-500 ml-2">app.webtexno.uz / {activeTab}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Jonli rejim
                  </div>
                </div>

                {/* SCREEN 1: KANBAN BOARD */}
                {activeTab === 'kanban' && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    {/* Col: Yangi */}
                    <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/20">
                      <div className="flex items-center justify-between mb-3 text-xs font-bold text-blue-400 uppercase">
                        <span>Yangi</span>
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">2</span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 shadow">
                          <span className="text-[9px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                            Urgent
                          </span>
                          <h4 className="text-xs font-bold text-white mt-1.5">To‘lov shlyuzi integratsiyasi</h4>
                          <p className="text-[10px] text-slate-400 mt-0.5">Payme va Click API tekshiruvi</p>
                          <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
                            <span>Sardor R.</span>
                            <span className="text-rose-400 font-semibold">Bugun</span>
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 shadow">
                          <span className="text-[9px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            High
                          </span>
                          <h4 className="text-xs font-bold text-white mt-1.5">Mobil ilova dizayn konsepti</h4>
                          <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
                            <span>Malika K.</span>
                            <span>Ertaga</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Col: Jarayonda */}
                    <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                      <div className="flex items-center justify-between mb-3 text-xs font-bold text-amber-400 uppercase">
                        <span>Jarayonda</span>
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">1</span>
                      </div>
                      <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 shadow">
                        <span className="text-[9px] font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">
                          Medium
                        </span>
                        <h4 className="text-xs font-bold text-white mt-1.5">PostgreSQL keshini sozlash</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Redis va tezkor xotira</p>
                        <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Dilshod K.</span>
                          <span>3 kun qoldi</span>
                        </div>
                      </div>
                    </div>

                    {/* Col: Bajarildi */}
                    <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                      <div className="flex items-center justify-between mb-3 text-xs font-bold text-emerald-400 uppercase">
                        <span>Bajarildi</span>
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">3</span>
                      </div>
                      <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 shadow opacity-90">
                        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          Yakunlangan
                        </span>
                        <h4 className="text-xs font-bold text-white mt-1.5 line-through text-slate-400">
                          JWT avtorizatsiya va RBAC
                        </h4>
                        <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-emerald-400">
                          <span>Shoxrux A.</span>
                          <span>Bajarildi ✓</span>
                        </div>
                      </div>
                    </div>

                    {/* Col: Bekor qilindi */}
                    <div className="p-3 rounded-xl bg-slate-500/5 border border-slate-500/20">
                      <div className="flex items-center justify-between mb-3 text-xs font-bold text-slate-400 uppercase">
                        <span>Bekor qilindi</span>
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">0</span>
                      </div>
                      <div className="h-24 flex items-center justify-center border border-dashed border-slate-800 rounded-lg text-[11px] text-slate-600">
                        Bekor qilinganlar yo‘q
                      </div>
                    </div>
                  </div>
                )}

                {/* SCREEN 2: ANALYTICS & DASHBOARD */}
                {activeTab === 'dashboard' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-[#070b14] border border-slate-800">
                        <span className="text-[10px] text-slate-400">Jami topshiriqlar</span>
                        <p className="text-xl font-bold text-white mt-1">128 ta</p>
                        <span className="text-[10px] text-emerald-400 font-semibold">+18% o‘sish</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#070b14] border border-slate-800">
                        <span className="text-[10px] text-slate-400">Faol mijozlar</span>
                        <p className="text-xl font-bold text-white mt-1">42 ta</p>
                        <span className="text-[10px] text-blue-400 font-semibold">100% faol</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#070b14] border border-slate-800">
                        <span className="text-[10px] text-slate-400">Muvaffaqiyat ko‘rsatkichi</span>
                        <p className="text-xl font-bold text-emerald-400 mt-1">94.8%</p>
                        <span className="text-[10px] text-slate-400">O‘rtacha ko‘rsatkich</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#070b14] border border-slate-800">
                        <span className="text-[10px] text-slate-400">Muddati o‘tgan</span>
                        <p className="text-xl font-bold text-rose-400 mt-1">0 ta</p>
                        <span className="text-[10px] text-emerald-400 font-semibold">Nazorat ostida</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#070b14] border border-slate-800 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>Topshiriqlar bajarilish holati</span>
                        <span className="text-blue-400">94.8% yakunlandi</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className="w-[94%] h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 rounded-full" />
                      </div>
                    </div>
                  </div>
                )}

                {/* SCREEN 3: CLIENTS CRM TABLE */}
                {activeTab === 'clients' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                          <th className="py-2.5 px-3">Mijoz / Tashkilot</th>
                          <th className="py-2.5 px-3">Aloqa</th>
                          <th className="py-2.5 px-3">Manzil</th>
                          <th className="py-2.5 px-3">Holat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        <tr className="hover:bg-slate-800/30">
                          <td className="py-3 px-3">
                            <span className="font-bold text-white">Malika Karimova</span>
                            <span className="block text-[10px] text-blue-400">Uzum Market Partner</span>
                          </td>
                          <td className="py-3 px-3 text-slate-300">
                            <span>+998 90 123 45 67</span>
                            <span className="block text-[10px] text-slate-500">malika@uzum.uz</span>
                          </td>
                          <td className="py-3 px-3 text-slate-400">Toshkent sh., Mirobod</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Hamkor
                            </span>
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-800/30">
                          <td className="py-3 px-3">
                            <span className="font-bold text-white">Sardor Rashidov</span>
                            <span className="block text-[10px] text-indigo-400">Payme FinTech</span>
                          </td>
                          <td className="py-3 px-3 text-slate-300">
                            <span>+998 93 555 88 99</span>
                            <span className="block text-[10px] text-slate-500">sardor@payme.uz</span>
                          </td>
                          <td className="py-3 px-3 text-slate-400">Toshkent sh., Yunusobod</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              Faol shartnoma
                            </span>
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-800/30">
                          <td className="py-3 px-3">
                            <span className="font-bold text-white">Dilshodbek Olimov</span>
                            <span className="block text-[10px] text-cyan-400">IT Park Rezident</span>
                          </td>
                          <td className="py-3 px-3 text-slate-300">
                            <span>+998 97 777 00 11</span>
                            <span className="block text-[10px] text-slate-500">dilshod@itpark.uz</span>
                          </td>
                          <td className="py-3 px-3 text-slate-400">Samarqand sh., Registon</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              Muzokarada
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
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
