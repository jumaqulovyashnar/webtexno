export type UserRole = 'admin' | 'manager' | 'employee';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface Client {
  id: string;
  full_name: string;
  company_name: string;
  phone: string;
  email: string;
  address: string;
  description: string;
  created_by_id?: string;
  created_by_name?: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: Client[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export type TaskStatus = 'New' | 'In Progress' | 'Completed' | 'Cancelled';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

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
  created_by_name: string;
  is_overdue: boolean;
  comments_count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: Task[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface DashboardSummary {
  role: UserRole;
  total_clients: number;
  total_tasks: number;
  tasks_by_status: Record<TaskStatus, number>;
  tasks_by_priority: Record<TaskPriority, number>;
  overdue_tasks_count: number;
  completed_tasks_count: number;
  active_users_count?: number;
}

export interface RecentTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  client_name: string;
  assigned_to_name: string | null;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
}

export interface DashboardTasks {
  recent_tasks: RecentTask[];
  overdue_tasks: RecentTask[];
}
