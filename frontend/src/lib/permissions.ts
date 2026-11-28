/**
 * Frontend ruxsatlari — backend common/permissions.py bilan bir xil qoidalar.
 * Faqat UI'da tugmalarni ko'rsatish/yashirish uchun; haqiqiy tekshiruv backendda.
 */
import type { Client, Task, User } from '@/types';

export const isAdmin = (u?: User | null) => u?.role === 'admin';
export const isManager = (u?: User | null) => u?.role === 'manager';
export const isEmployee = (u?: User | null) => u?.role === 'employee';

export const canCreateClient = (u?: User | null) => isAdmin(u) || isManager(u);
export const canEditClient = (u: User | null | undefined, c: Client) =>
  isAdmin(u) || (isManager(u) && c.created_by_id === u?.id);

export const canCreateTask = canCreateClient;
export const canEditTask = (u: User | null | undefined, t: Task) =>
  isAdmin(u) || (isManager(u) && t.created_by_id === u?.id);
export const canChangeStatus = (u: User | null | undefined, t: Task) =>
  canEditTask(u, t) || t.assigned_to_id === u?.id;
