import { z } from 'zod';

const email = z.string().trim().min(1, 'Email kiritilishi shart').email('Yaroqli email manzil kiriting');
const phone = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\+?[0-9\s\-()]{7,20}$/.test(v), 'Telefon raqam formati noto‘g‘ri');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Parol kiritilishi shart'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    first_name: z.string().trim().min(2, 'Ism kamida 2 ta harf'),
    last_name: z.string().trim(),
    email,
    phone,
    password: z.string().min(6, 'Parol kamida 6 belgidan iborat bo‘lishi kerak'),
    confirmPassword: z.string().min(1, 'Parolni tasdiqlang'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Parollar mos kelmadi',
    path: ['confirmPassword'],
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const clientSchema = z.object({
  full_name: z.string().trim().min(2, 'To‘liq ism kamida 2 ta belgi'),
  company_name: z.string().trim(),
  phone,
  email: z.string().trim().email('Yaroqli email kiriting').or(z.literal('')),
  address: z.string().trim(),
  description: z.string().trim(),
});
export type ClientInput = z.infer<typeof clientSchema>;

export const taskSchema = z.object({
  title: z.string().trim().min(2, 'Sarlavha kamida 2 ta belgi'),
  description: z.string(),
  client_id: z.string().min(1, 'Mijozni tanlang'),
  assigned_to_id: z.string(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  status: z.enum(['New', 'In Progress', 'Completed', 'Cancelled']),
  due_date: z.string(),
});
export type TaskInput = z.infer<typeof taskSchema>;

export const userSchema = z.object({
  first_name: z.string().trim(),
  last_name: z.string().trim(),
  email,
  phone,
  role: z.enum(['admin', 'manager', 'employee']),
  password: z.string().refine((v) => v === '' || v.length >= 6, 'Parol kamida 6 belgi'),
});
export type UserInput = z.infer<typeof userSchema>;

export const commentSchema = z.object({
  comment: z.string().trim().min(1, 'Izoh matnini kiriting'),
});
export type CommentInput = z.infer<typeof commentSchema>;
