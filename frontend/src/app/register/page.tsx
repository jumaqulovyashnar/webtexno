'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Info } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { Alert, Button, Field, Input, PasswordInput } from '@/components/ui';
import { ApiError, errorMessage } from '@/lib/api';
import { registerSchema, type RegisterInput } from '@/lib/validations';
import { useAuth } from '@/store/auth';

const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'password'] as const;

export default function RegisterPage() {
  const registerUser = useAuth((s) => s.register);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { first_name: '', last_name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ confirmPassword: _confirm, ...payload }: RegisterInput) => {
    setServerError(null);
    try {
      await registerUser(payload); // rol yuborilmaydi — backend avtomatik 'employee' beradi
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        FIELDS.forEach((f) => err.fieldErrors[f] && setError(f, { message: err.fieldErrors[f] }));
      } else {
        setServerError(errorMessage(err));
      }
    }
  };

  return (
    <AuthShell
      title="Ro‘yxatdan o‘tish"
      subtitle="Yangi hisob yarating"
      footer={
        <>
          Hisobingiz bormi?{' '}
          <Link href="/login" className="font-semibold text-blue-400 hover:text-blue-300">
            Kirish
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate autoComplete="off" className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Ism" error={errors.first_name?.message} required>
            <Input autoComplete="off" placeholder="Ali" invalid={!!errors.first_name} {...register('first_name')} />
          </Field>
          <Field label="Familiya" error={errors.last_name?.message}>
            <Input autoComplete="off" placeholder="Valiyev" {...register('last_name')} />
          </Field>
        </div>
        <Field label="Email" error={errors.email?.message} required>
          <Input type="email" autoComplete="off" placeholder="ali@example.com" invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label="Telefon" error={errors.phone?.message}>
          <Input type="tel" autoComplete="off" placeholder="+998 90 123 45 67" invalid={!!errors.phone} {...register('phone')} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Parol" error={errors.password?.message} required>
            <PasswordInput autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
          </Field>
          <Field label="Parolni tasdiqlang" error={errors.confirmPassword?.message} required>
            <PasswordInput autoComplete="new-password" invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
          </Field>
        </div>
        <p className="flex items-start gap-2 rounded-xl bg-blue-500/5 px-3 py-2.5 text-xs text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
          Yangi hisoblar &quot;Xodim&quot; rolida yaratiladi. Rolni Administrator o‘zgartiradi.
        </p>
        <Button type="submit" loading={isSubmitting} className="w-full" icon={<ArrowRight className="h-4 w-4" />}>
          Ro‘yxatdan o‘tish
        </Button>
      </form>
    </AuthShell>
  );
}
