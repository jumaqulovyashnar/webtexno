'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppLayout } from '@/components/layout/AppLayout';
import { useUserStore } from '@/store/useUserStore';
import { userFormSchema, UserFormInput } from '@/lib/validations';
import { User, UserRole } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  Plus,
  User as UserIcon,
  Shield,
  Briefcase,
  Check,
  X,
  Edit2,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';

export default function UsersPage() {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const {
    users,
    isLoading,
    error,
    fetchUsers,
    createUser,
    updateUser,
    toggleStatus,
    clearError,
  } = useUserStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormInput>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: '',
      first_name: '',
      last_name: '',
      phone: '',
      role: 'employee',
      password: '',
    },
  });

  useEffect(() => {
    if (!isAdmin) {
      router.push('/dashboard');
      return;
    }
    fetchUsers();
  }, [isAdmin, router, fetchUsers]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    clearError();
    reset({
      email: '',
      first_name: '',
      last_name: '',
      phone: '',
      role: 'employee',
      password: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (targetUser: User) => {
    setEditingUser(targetUser);
    clearError();
    reset({
      email: targetUser.email,
      first_name: targetUser.first_name || '',
      last_name: targetUser.last_name || '',
      phone: targetUser.phone || '',
      role: targetUser.role,
      password: '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (data: UserFormInput) => {
    try {
      if (editingUser) {
        const payload: any = {
          first_name: data.first_name,
          last_name: data.last_name,
          phone: data.phone,
          role: data.role,
        };
        if (data.password && data.password.length >= 6) {
          payload.password = data.password;
        }
        await updateUser(editingUser.id, payload);
      } else {
        if (!data.email || !data.email.includes('@')) {
          setError('email', { message: 'Yaroqli email kiriting' });
          return;
        }
        if (!data.password || data.password.length < 6) {
          setError('password', { message: 'Parol kamida 6 belgidan iborat bo‘lishi lozim' });
          return;
        }
        await createUser(data);
      }
      setModalOpen(false);
    } catch {
      // error handled in store
    }
  };

  const handleToggleStatus = async (targetUser: User) => {
    const nextStatus = !targetUser.is_active;
    const actionName = nextStatus ? 'faollashtirish' : 'faolsizlantirish';
    if (!confirm(`Foydalanuvchi ${targetUser.email} ni ${actionName}ni tasdiqlaysizmi?`)) {
      return;
    }

    try {
      await toggleStatus(targetUser.id, nextStatus);
    } catch (err: any) {
      alert(err.message || 'Holatni o‘zgartirishda xatolik');
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Shield className="w-3 h-3" /> Admin
          </span>
        );
      case 'manager':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Briefcase className="w-3 h-3" /> Manager
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <UserIcon className="w-3 h-3" /> Employee
          </span>
        );
    }
  };

  return (
    <AppLayout title="Foydalanuvchilar va Xodimlar boshqaruvi">
      <div className="space-y-6">
        {/* Header bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              Tizim foydalanuvchilari ({users.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Faqat Administrator uchun: xodimlarga rol berish, tahrirlash va faolsizlantirish
            </p>
          </div>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-600/30 transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Foydalanuvchi qo‘shish</span>
          </button>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Users Table */}
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4 sm:px-6">Foydalanuvchi</th>
                  <th className="py-3.5 px-4">Telefon</th>
                  <th className="py-3.5 px-4">Rol</th>
                  <th className="py-3.5 px-4">Holat</th>
                  <th className="py-3.5 px-4">Qo‘shilgan sana</th>
                  <th className="py-3.5 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs">
                {isLoading && users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Yuklanmoqda...
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="font-semibold text-white">
                          {u.first_name} {u.last_name}
                        </div>
                        <div className="text-[11px] text-slate-400">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">{u.phone || '—'}</td>
                      <td className="py-3.5 px-4">{getRoleBadge(u.role)}</td>
                      <td className="py-3.5 px-4">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            <Check className="w-3 h-3" /> Faol
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full">
                            <X className="w-3 h-3" /> Nofaol
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {new Date(u.created_at).toLocaleDateString('uz-UZ')}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 transition"
                          title="Tahrirlash"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(u)}
                          disabled={u.id === user?.id}
                          className={`p-1.5 rounded-lg transition ${
                            u.is_active
                              ? 'text-slate-400 hover:text-rose-400 hover:bg-rose-500/10'
                              : 'text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10'
                          } disabled:opacity-30`}
                          title={u.is_active ? 'Faolsizlantirish' : 'Faollashtirish'}
                        >
                          {u.is_active ? (
                            <ToggleRight className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-slate-500" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal with React Hook Form + Zod */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">
                {editingUser ? 'Foydalanuvchini tahrirlash' : 'Yangi foydalanuvchi yaratish'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="m-6 mb-0 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Ism</label>
                  <input
                    type="text"
                    {...register('first_name')}
                    placeholder="Ism"
                    className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Familiya</label>
                  <input
                    type="text"
                    {...register('last_name')}
                    placeholder="Familiya"
                    className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Email manzil *
                  </label>
                  <input
                    type="email"
                    {...register('email')}
                    placeholder="xodim@webtexno.uz"
                    className={`w-full bg-[#090d16] border ${
                      errors.email ? 'border-rose-500' : 'border-slate-700'
                    } rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500`}
                  />
                  {errors.email && (
                    <p className="text-[11px] text-rose-400 mt-1">{String(errors.email?.message)}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Telefon</label>
                <input
                  type="tel"
                  {...register('phone')}
                  placeholder="+998 90 123 45 67"
                  className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Rolni belgilash *
                </label>
                <select
                  {...register('role')}
                  className="w-full bg-[#090d16] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="employee">Employee (Xodim)</option>
                  <option value="manager">Manager (Menejer)</option>
                  <option value="admin">Admin (Administrator)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {editingUser ? 'Yangi parol (ixtiyoriy)' : 'Parol *'}
                </label>
                <input
                  type="password"
                  {...register('password')}
                  placeholder={editingUser ? 'O‘zgartirish uchun kiriting' : 'Kamida 6 ta belgi'}
                  className={`w-full bg-[#090d16] border ${
                    errors.password ? 'border-rose-500' : 'border-slate-700'
                  } rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500`}
                />
                {errors.password && (
                  <p className="text-[11px] text-rose-400 mt-1">{String(errors.password?.message)}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-600/30 transition"
                >
                  {isSubmitting ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
