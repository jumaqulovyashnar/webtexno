import { z } from 'zod';

// Auth Validation Schemas
export const loginSchema = z.object({
  email: z.string().min(1, 'Email kiritilishi shart').email('Yaroqli email manzil kiriting'),
  password: z.string().min(1, 'Parol kiritilishi shart').min(6, 'Parol kamida 6 belgidan iborat bo‘lishi lozim'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  email: z.string().min(1, 'Email kiritilishi shart').email('Yaroqli email manzil kiriting'),
  phone: z.string(),
  password: z.string().min(6, 'Parol kamida 6 belgidan iborat bo‘lishi lozim'),
  confirmPassword: z.string().min(1, 'Parolni tasdiqlash shart'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Kiritilgan parollar bir-biriga mos kelmadi',
  path: ['confirmPassword'],
});
export type RegisterInput = z.infer<typeof registerSchema>;

// Client Validation Schemas
export const clientFormSchema = z.object({
  full_name: z.string().min(2, 'Mijoz to‘liq ismi kamida 2 ta belgidan iborat bo‘lishi lozim'),
  company_name: z.string(),
  phone: z.string(),
  email: z.string().email('Yaroqli email kiriting').or(z.literal('')),
  address: z.string(),
  description: z.string(),
});
export type ClientFormInput = z.infer<typeof clientFormSchema>;

// Task Validation Schemas
export const taskFormSchema = z.object({
  title: z.string().min(2, 'Topshiriq sarlavhasi kamida 2 ta belgidan iborat bo‘lishi shart'),
  description: z.string(),
  client_id: z.string().min(1, 'Mijozni tanlash shart'),
  assigned_to_id: z.string().nullable(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  due_date: z.string().nullable(),
});
export type TaskFormInput = z.infer<typeof taskFormSchema>;

export const commentFormSchema = z.object({
  comment: z.string().min(1, 'Izoh matnini kiriting'),
});
export type CommentFormInput = z.infer<typeof commentFormSchema>;

// User Management Validation Schemas (Admin)
export const userFormSchema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  phone: z.string(),
  role: z.enum(['admin', 'manager', 'employee']),
  password: z.string(),
});
export type UserFormInput = z.infer<typeof userFormSchema>;
