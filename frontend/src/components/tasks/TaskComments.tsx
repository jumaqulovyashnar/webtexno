'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Pencil, Send, Trash2, X } from 'lucide-react';
import { Avatar, Button, EmptyState, ErrorState, IconButton, PageLoader, RoleBadge, Textarea } from '@/components/ui';
import { useFetch } from '@/hooks/useFetch';
import { commentsApi, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { commentSchema, type CommentInput } from '@/lib/validations';
import { useAuth } from '@/store/auth';
import { toast } from '@/store/toast';
import type { TaskComment } from '@/types';

/** Izohlar: GET/POST /tasks/{id}/comments/, PATCH/DELETE /comments/{id}/ (faqat muallif) */
export function TaskComments({ taskId, onCountChange }: { taskId: string; onCountChange: (delta: number) => void }) {
  const user = useAuth((s) => s.user);
  const comments = useFetch(() => commentsApi.list(taskId), `comments-${taskId}`);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommentInput>({ resolver: zodResolver(commentSchema), defaultValues: { comment: '' } });

  const setList = (fn: (list: TaskComment[]) => TaskComment[]) => comments.setData((prev) => fn(prev ?? []));

  const onCreate = async ({ comment }: CommentInput) => {
    try {
      const created = await commentsApi.create(taskId, comment);
      setList((list) => [...list, created]);
      onCountChange(1);
      reset();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const onUpdate = async (id: string) => {
    if (!editText.trim()) return;
    setBusyId(id);
    try {
      const updated = await commentsApi.update(id, editText);
      setList((list) => list.map((c) => (c.id === id ? updated : c)));
      setEditingId(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const onDelete = async (id: string) => {
    setBusyId(id);
    try {
      await commentsApi.remove(id);
      setList((list) => list.filter((c) => c.id !== id));
      onCountChange(-1);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section>
      <h3 className="mb-3 text-sm font-bold text-white">Izohlar ({comments.data?.length ?? 0})</h3>
      {comments.error ? (
        <ErrorState message={comments.error} onRetry={comments.reload} />
      ) : !comments.data ? (
        <PageLoader />
      ) : comments.data.length === 0 ? (
        <EmptyState title="Hali izoh yo‘q" description="Birinchi bo‘lib fikr bildiring" />
      ) : (
        <ul className="space-y-3">
          {comments.data.map((c) => {
            const own = c.user_id === user?.id;
            return (
              <li key={c.id} className="flex gap-3">
                <Avatar name={c.user_name} />
                <div className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold text-slate-100">{c.user_name}</span>
                    <RoleBadge role={c.user_role} />
                    <span className="text-[11px] text-slate-500">
                      {formatDate(c.created_at, true)}
                      {c.updated_at !== c.created_at && ' · tahrirlangan'}
                    </span>
                    {own && editingId !== c.id && (
                      <span className="ml-auto flex">
                        <IconButton label="Izohni tahrirlash" onClick={() => { setEditingId(c.id); setEditText(c.comment); }}>
                          <Pencil className="h-3.5 w-3.5" />
                        </IconButton>
                        <IconButton label="Izohni o‘chirish" disabled={busyId === c.id} onClick={() => onDelete(c.id)} className="hover:text-rose-300">
                          <Trash2 className="h-3.5 w-3.5" />
                        </IconButton>
                      </span>
                    )}
                  </div>
                  {editingId === c.id ? (
                    <div className="mt-2 space-y-2">
                      <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} className="min-h-[64px]" autoFocus />
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="secondary" icon={<X className="h-3.5 w-3.5" />} onClick={() => setEditingId(null)}>
                          Bekor
                        </Button>
                        <Button size="sm" loading={busyId === c.id} icon={<Check className="h-3.5 w-3.5" />} onClick={() => onUpdate(c.id)}>
                          Saqlash
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-300">{c.comment}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit(onCreate)} className="mt-4 flex items-start gap-2">
        <div className="flex-1">
          <Textarea placeholder="Izoh yozing..." className="min-h-[44px]" rows={2} invalid={!!errors.comment} {...register('comment')} />
          {errors.comment && <p className="mt-1 text-[11px] text-rose-400">{errors.comment.message}</p>}
        </div>
        <Button type="submit" loading={isSubmitting} icon={<Send className="h-4 w-4" />} aria-label="Yuborish">
          <span className="hidden sm:inline">Yuborish</span>
        </Button>
      </form>
    </section>
  );
}
