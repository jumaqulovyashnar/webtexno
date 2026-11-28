// Backend (DRF) javob formatlari bilan 1:1 mos type'lar

export type UserRole = 'admin' | 'manager' | 'employee';
export type TaskStatus = 'New' | 'In Progress' | 'Completed' | 'Cancelled';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserShort {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface Client {
  id: string;
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  description: string;
  created_by_id: string | null;
  created_by_name: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  client_id: string;
  client_name: string;
  client_company: string;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  created_by_id: string;
  created_by_name: string | null;
  is_overdue: boolean;
  comments_count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface DailyCount {
  date: string;
  created: number;
  completed: number;
}

export interface DashboardSummary {
  role: UserRole;
  total_clients: number;
  new_clients_this_month: number;
  total_tasks: number;
  tasks_by_status: Record<TaskStatus, number>;
  tasks_by_priority: Record<TaskPriority, number>;
  overdue_tasks_count: number;
  completed_tasks_count: number;
  completion_rate: number;
  tasks_last_7_days: DailyCount[];
  active_users_count: number | null;
}

export interface DashboardTasks {
  recent_tasks: Task[];
  overdue_tasks: Task[];
}

export interface MessageResponse {
  success: boolean;
  message: string;
}

// ---- So'rov payloadlari ----

export interface RegisterPayload {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
}

export interface UserPayload {
  email?: string;
  password?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  role?: UserRole;
  is_active?: boolean;
}

export type ClientPayload = Pick<Client, 'full_name' | 'company_name' | 'phone' | 'email' | 'address' | 'description'>;

export interface TaskPayload {
  title: string;
  description: string;
  client_id: string;
  assigned_to_id: string | null;
  priority: TaskPriority;
  status?: TaskStatus;
  due_date: string | null;
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;
