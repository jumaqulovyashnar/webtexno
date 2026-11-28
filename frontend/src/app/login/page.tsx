'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { Alert, Button, Field, Input, PasswordInput } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { loginSchema, type LoginInput } from '@/lib/validations';
import { useAuth } from '@/store/auth';

export default function LoginPage() {
  const login = useAuth((s) => s.login);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    try {
      await login(data.email, data.password);
    } catch (err) {
      setServerError(errorMessage(err));
    }
  };

  return (
    <AuthShell
      title="Tizimga kirish"
      subtitle="Davom etish uchun hisob ma‘lumotlaringizni kiriting"
      footer={
        <>
          Hisobingiz yo‘qmi?{' '}
          <Link href="/register" className="font-semibold text-blue-400 hover:text-blue-300">
            Ro‘yxatdan o‘ting
          </Link>
        </>
      }
    >
      {/* autoComplete="off" — brauzer saqlangan login/parolni avtomatik qo'ymaydi, maydonlar toza ochiladi */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate autoComplete="off" className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Field label="Email" error={errors.email?.message} required>
          <Input type="email" autoComplete="off" placeholder="email@example.com" invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label="Parol" error={errors.password?.message} required>
          <PasswordInput autoComplete="new-password" placeholder="••••••••" invalid={!!errors.password} {...register('password')} />
        </Field>
        <Button type="submit" loading={isSubmitting} className="w-full" icon={<ArrowRight className="h-4 w-4" />}>
          Kirish
        </Button>
      </form>
    </AuthShell>
  );
}
