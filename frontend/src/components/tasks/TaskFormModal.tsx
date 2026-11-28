'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui';
import { ApiError, errorMessage, tasksApi } from '@/lib/api';
import { fromDateTimeInput, PRIORITY_LABEL, STATUS_LABEL, TASK_PRIORITIES, TASK_STATUSES, toDateTimeInput } from '@/lib/utils';
import { taskSchema, type TaskInput } from '@/lib/validations';
import { toast } from '@/store/toast';
import type { Client, Task, UserShort } from '@/types';

const EMPTY: TaskInput = {
  title: '',
  description: '',
  client_id: '',
  assigned_to_id: '',
  priority: 'Medium',
  status: 'New',
  due_date: '',
};
const KEYS = Object.keys(EMPTY) as (keyof TaskInput)[];

interface Props {
  open: boolean;
  task: Task | null; // null — yangi topshiriq
  clients: Client[];
  assignees: UserShort[];
  onClose: () => void;
  onSaved: (task: Task) => void;
}

export function TaskFormModal({ open, task, clients, assignees, onClose, onSaved }: Props) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskInput>({ resolver: zodResolver(taskSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    reset(
      task
        ? {
            title: task.title,
            description: task.description,
            client_id: task.client_id,
            assigned_to_id: task.assigned_to_id ?? '',
            priority: task.priority,
            status: task.status,
            due_date: toDateTimeInput(task.due_date),
          }
        : { ...EMPTY, client_id: clients.length === 1 ? clients[0].id : '' },
    );
  }, [open, task, clients, reset]);

  // Tahrirlashda joriy mijoz/xodim ro'yxatda bo'lmasa ham (masalan, nofaol) ko'rinib tursin
  const clientOptions = task && !clients.some((c) => c.id === task.client_id)
    ? [{ id: task.client_id, full_name: task.client_name } as Client, ...clients]
    : clients;
  const assigneeOptions = task?.assigned_to_id && !assignees.some((u) => u.id === task.assigned_to_id)
    ? [{ id: task.assigned_to_id, full_name: task.assigned_to_name || '—' } as UserShort, ...assignees]
    : assignees;

  const onSubmit = async (data: TaskInput) => {
    setServerError(null);
    const payload = {
      title: data.title,
      description: data.description,
      client_id: data.client_id,
      assigned_to_id: data.assigned_to_id || null,
      priority: data.priority,
      due_date: fromDateTimeInput(data.due_date),
    };
    try {
      let saved: Task;
      if (task) {
        // Faqat o'zgargan bog'lanishlar yuboriladi (o'chirilgan mijoz / nofaol xodim tufayli xato bo'lmasligi uchun)
        const { client_id, assigned_to_id, ...rest } = payload;
        saved = await tasksApi.update(task.id, {
          ...rest,
          status: data.status,
          ...(client_id !== task.client_id ? { client_id } : {}),
          ...(assigned_to_id !== task.assigned_to_id ? { assigned_to_id } : {}),
        });
      } else {
        saved = await tasksApi.create(payload);
      }
      toast.success(task ? 'Topshiriq yangilandi' : 'Topshiriq yaratildi');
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
      title={task ? 'Topshiriqni tahrirlash' : 'Yangi topshiriq'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Bekor qilish
          </Button>
          <Button type="submit" form="task-form" loading={isSubmitting}>
            Saqlash
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {serverError && (
          <div className="sm:col-span-2">
            <Alert>{serverError}</Alert>
          </div>
        )}
        <Field label="Sarlavha" error={errors.title?.message} required className="sm:col-span-2">
          <Input placeholder="Masalan: Shartnoma loyihasini tayyorlash" invalid={!!errors.title} {...register('title')} />
        </Field>
        <Field label="Mijoz" error={errors.client_id?.message} required>
          <Controller
            control={control}
            name="client_id"
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.client_id}
                placeholder="Mijozni tanlang"
                options={clientOptions.map((c) => ({
                  value: c.id,
                  label: c.company_name ? `${c.full_name} — ${c.company_name}` : c.full_name,
                }))}
              />
            )}
          />
        </Field>
        <Field label="Xodim" error={errors.assigned_to_id?.message}>
          <Controller
            control={control}
            name="assigned_to_id"
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.assigned_to_id}
                options={[{ value: '', label: 'Biriktirilmagan' }, ...assigneeOptions.map((u) => ({ value: u.id, label: u.full_name }))]}
              />
            )}
          />
        </Field>
        <Field label="Ustuvorlik" error={errors.priority?.message}>
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={field.onChange}
                options={TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
              />
            )}
          />
        </Field>
        {task ? (
          <Field label="Holat" error={errors.status?.message}>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={TASK_STATUSES.map((st) => ({ value: st, label: STATUS_LABEL[st] }))}
                />
              )}
            />
          </Field>
        ) : (
          <div className="hidden sm:block" />
        )}
        <Field label="Muddat" error={errors.due_date?.message} className="sm:col-span-2">
          <Input type="datetime-local" invalid={!!errors.due_date} {...register('due_date')} />
        </Field>
        <Field label="Tavsif" error={errors.description?.message} className="sm:col-span-2">
          <Textarea placeholder="Topshiriq tafsilotlari" {...register('description')} />
        </Field>
      </form>
    </Modal>
  );
}
