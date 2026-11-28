'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, Input, Modal, PageLoader, PasswordInput, Select } from '@/components/ui';
import { ApiError, errorMessage, usersApi } from '@/lib/api';
import { ROLE_LABEL, USER_ROLES } from '@/lib/utils';
import { userSchema, type UserInput } from '@/lib/validations';
import { toast } from '@/store/toast';
import type { User } from '@/types';

const EMPTY: UserInput = { first_name: '', last_name: '', email: '', phone: '', role: 'employee', password: '' };
const KEYS = Object.keys(EMPTY) as (keyof UserInput)[];

interface Props {
  open: boolean;
  userId: string | null; // null — yangi foydalanuvchi
  onClose: () => void;
  onSaved: (user: User) => void;
}

/** Tahrirlashda GET /users/{id}/ orqali eng so'nggi ma'lumot olinadi */
export function UserFormModal({ open, userId, onClose, onSaved }: Props) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserInput>({ resolver: zodResolver(userSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (!userId) {
      reset(EMPTY);
      return;
    }
    setLoading(true);
    usersApi
      .get(userId)
      .then((u) => reset({ first_name: u.first_name, last_name: u.last_name, email: u.email, phone: u.phone, role: u.role, password: '' }))
      .catch((err) => setServerError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [open, userId, reset]);

  const onSubmit = async ({ password, ...data }: UserInput) => {
    setServerError(null);
    if (!userId && !password) {
      setError('password', { message: 'Yangi foydalanuvchi uchun parol majburiy' });
      return;
    }
    try {
      const payload = password ? { ...data, password } : data;
      const saved = userId ? await usersApi.update(userId, payload) : await usersApi.create(payload);
      toast.success(userId ? 'Foydalanuvchi yangilandi' : 'Foydalanuvchi yaratildi');
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError) {
        KEYS.forEach((k) => err.fieldErrors[k] && setError(k, { message: err.fieldErrors[k] }));
      }
      setServerError(errorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={userId ? 'Foydalanuvchini tahrirlash' : 'Yangi foydalanuvchi'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Bekor qilish
          </Button>
          <Button type="submit" form="user-form" loading={isSubmitting} disabled={loading}>
            Saqlash
          </Button>
        </>
      }
    >
      {loading ? (
        <PageLoader />
      ) : (
        <form id="user-form" onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {serverError && (
            <div className="sm:col-span-2">
              <Alert>{serverError}</Alert>
            </div>
          )}
          <Field label="Ism" error={errors.first_name?.message}>
            <Input {...register('first_name')} />
          </Field>
          <Field label="Familiya" error={errors.last_name?.message}>
            <Input {...register('last_name')} />
          </Field>
          <Field label="Email" error={errors.email?.message} required>
            <Input type="email" invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Telefon" error={errors.phone?.message}>
            <Input type="tel" invalid={!!errors.phone} {...register('phone')} />
          </Field>
          <Field label="Rol" error={errors.role?.message} required>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={USER_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
                />
              )}
            />
          </Field>
          <Field
            label={userId ? 'Yangi parol' : 'Parol'}
            error={errors.password?.message}
            hint={userId ? 'O‘zgartirmaslik uchun bo‘sh qoldiring' : undefined}
            required={!userId}
          >
            <PasswordInput autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
          </Field>
        </form>
      )}
    </Modal>
  );
}
