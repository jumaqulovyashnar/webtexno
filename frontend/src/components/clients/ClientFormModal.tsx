'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, Input, Modal, Textarea } from '@/components/ui';
import { ApiError, clientsApi, errorMessage } from '@/lib/api';
import { clientSchema, type ClientInput } from '@/lib/validations';
import { toast } from '@/store/toast';
import type { Client } from '@/types';

const EMPTY: ClientInput = { full_name: '', company_name: '', phone: '', email: '', address: '', description: '' };
const KEYS = Object.keys(EMPTY) as (keyof ClientInput)[];

interface Props {
  open: boolean;
  client: Client | null; // null — yangi mijoz
  onClose: () => void;
  onSaved: (client: Client) => void;
}

export function ClientFormModal({ open, client, onClose, onSaved }: Props) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ClientInput>({ resolver: zodResolver(clientSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    reset(client ? Object.fromEntries(KEYS.map((k) => [k, client[k] ?? ''])) as ClientInput : EMPTY);
  }, [open, client, reset]);

  const onSubmit = async (data: ClientInput) => {
    setServerError(null);
    try {
      const payload = { ...data, email: data.email ?? '' };
      const saved = client ? await clientsApi.update(client.id, payload) : await clientsApi.create(payload);
      toast.success(client ? 'Mijoz ma’lumotlari yangilandi' : 'Yangi mijoz qo‘shildi');
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        KEYS.forEach((k) => err.fieldErrors[k] && setError(k, { message: err.fieldErrors[k] }));
      }
      setServerError(errorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client ? 'Mijozni tahrirlash' : 'Yangi mijoz'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Bekor qilish
          </Button>
          <Button type="submit" form="client-form" loading={isSubmitting}>
            Saqlash
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {serverError && (
          <div className="sm:col-span-2">
            <Alert>{serverError}</Alert>
          </div>
        )}
        <Field label="To‘liq ism" error={errors.full_name?.message} required>
          <Input placeholder="Alisher Navoiy" invalid={!!errors.full_name} {...register('full_name')} />
        </Field>
        <Field label="Kompaniya" error={errors.company_name?.message}>
          <Input placeholder="Navoiy IT Hub" {...register('company_name')} />
        </Field>
        <Field label="Telefon" error={errors.phone?.message}>
          <Input type="tel" placeholder="+998 90 123 45 67" invalid={!!errors.phone} {...register('phone')} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" placeholder="info@company.uz" invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label="Manzil" error={errors.address?.message} className="sm:col-span-2">
          <Input placeholder="Toshkent sh., ..." {...register('address')} />
        </Field>
        <Field label="Izoh" error={errors.description?.message} className="sm:col-span-2">
          <Textarea placeholder="Mijoz haqida qo‘shimcha ma’lumot" {...register('description')} />
        </Field>
      </form>
    </Modal>
  );
}
