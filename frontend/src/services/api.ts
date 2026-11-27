import {
  AuthResponse,
  Client,
  ClientListResponse,
  DashboardSummary,
  DashboardTasks,
  Task,
  TaskComment,
  TaskListResponse,
  TaskPriority,
  TaskStatus,
  User,
  UserRole,
} from '@/types';

export class BaseApiClient {
  protected baseUrl: string;

  constructor() {
    this.baseUrl =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
  }

  protected getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('access_token');
    }
    return null;
  }

  protected getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('refresh_token');
    }
    return null;
  }

  protected setTokens(access: string, refresh?: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', access);
      if (refresh) {
        localStorage.setItem('refresh_token', refresh);
      }
    }
  }

  public clearTokens(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('current_user');
    }
  }

  protected async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      // Token eskirgan bo'lsa (401), refresh qilishga urinish
      if (response.status === 401 && !endpoint.includes('/auth/')) {
        const refreshed = await this.tryRefreshToken();
        if (refreshed) {
          headers['Authorization'] = `Bearer ${this.getToken()}`;
          const retryResponse = await fetch(url, {
            ...options,
            headers,
          });
          if (!retryResponse.ok) {
            const errData = await retryResponse.json().catch(() => ({}));
            throw new Error(errData.detail || errData.message || 'Xatolik yuz berdi');
          }
          return retryResponse.json();
        } else {
          this.clearTokens();
          if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
          throw new Error('Sessiya muddati tugadi. Qaytadan kiring.');
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let message = errorData.detail || errorData.message || `Server xatosi (${response.status})`;
        if (typeof message !== 'string') {
          message = JSON.stringify(message);
        }
        throw new Error(message);
      }

      return await response.json();
    } catch (error: any) {
      throw new Error(error.message || 'Tarmoqqa ulanishda xatolik.');
    }
  }

  private async tryRefreshToken(): Promise<boolean> {
    const refresh = this.getRefreshToken();
    if (!refresh) return false;

    try {
      const res = await fetch(`${this.baseUrl}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.access) {
          this.setTokens(data.access);
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }
}

export class AuthApiService extends BaseApiClient {
  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setTokens(data.access, data.refresh);
    if (typeof window !== 'undefined') {
      localStorage.setItem('current_user', JSON.stringify(data.user));
    }
    return data;
  }

  async register(params: {
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
  }): Promise<AuthResponse> {
    const data = await this.request<AuthResponse>('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.setTokens(data.access, data.refresh);
    if (typeof window !== 'undefined') {
      localStorage.setItem('current_user', JSON.stringify(data.user));
    }
    return data;
  }

  async getMe(): Promise<User> {
    const user = await this.request<User>('/auth/me/');
    if (typeof window !== 'undefined') {
      localStorage.setItem('current_user', JSON.stringify(user));
    }
    return user;
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout/', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      this.clearTokens();
    }
  }

  getCurrentUser(): User | null {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('current_user');
      if (raw) {
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
    }
    return null;
  }
}

export class UserApiService extends BaseApiClient {
  async listUsers(): Promise<User[]> {
    return this.request<User[]>('/users/');
  }

  async createUser(data: {
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
    role?: UserRole;
    is_active?: boolean;
  }): Promise<User> {
    return this.request<User>('/users/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getUser(id: string): Promise<User> {
    return this.request<User>(`/users/${id}/`);
  }

  async updateUser(id: string, data: Partial<User> & { password?: string }): Promise<User> {
    return this.request<User>(`/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async toggleStatus(id: string, is_active: boolean): Promise<User> {
    return this.request<User>(`/users/${id}/status/`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active }),
    });
  }
}

export class ClientApiService extends BaseApiClient {
  async listClients(params?: {
    search?: string;
    ordering?: string;
    page?: number;
    limit?: number;
  }): Promise<ClientListResponse> {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.ordering) q.append('ordering', params.ordering);
    if (params?.page) q.append('page', params.page.toString());
    if (params?.limit) q.append('limit', params.limit.toString());

    return this.request<ClientListResponse>(`/clients/?${q.toString()}`);
  }

  async getClient(id: string): Promise<Client> {
    return this.request<Client>(`/clients/${id}/`);
  }

  async createClient(data: {
    full_name: string;
    company_name?: string;
    phone?: string;
    email?: string;
    address?: string;
    description?: string;
  }): Promise<Client> {
    return this.request<Client>('/clients/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateClient(
    id: string,
    data: Partial<Client>
  ): Promise<Client> {
    return this.request<Client>(`/clients/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteClient(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/clients/${id}/`, {
      method: 'DELETE',
    });
  }
}

export class TaskApiService extends BaseApiClient {
  async listTasks(params?: {
    search?: string;
    status?: string;
    priority?: string;
    assigned_to?: string;
    client?: string;
    page?: number;
    limit?: number;
  }): Promise<TaskListResponse> {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.status) q.append('status', params.status);
    if (params?.priority) q.append('priority', params.priority);
    if (params?.assigned_to) q.append('assigned_to', params.assigned_to);
    if (params?.client) q.append('client', params.client);
    if (params?.page) q.append('page', params.page.toString());
    if (params?.limit) q.append('limit', params.limit.toString());

    return this.request<TaskListResponse>(`/tasks/?${q.toString()}`);
  }

  async getTask(id: string): Promise<Task> {
    return this.request<Task>(`/tasks/${id}/`);
  }

  async createTask(data: {
    title: string;
    description?: string;
    client_id: string;
    assigned_to_id?: string | null;
    priority?: TaskPriority;
    due_date?: string | null;
  }): Promise<Task> {
    return this.request<Task>('/tasks/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTask(
    id: string,
    data: Partial<{
      title: string;
      description: string;
      client_id: string;
      assigned_to_id: string | null;
      status: TaskStatus;
      priority: TaskPriority;
      due_date: string | null;
    }>
  ): Promise<Task> {
    return this.request<Task>(`/tasks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async updateStatus(id: string, status: TaskStatus): Promise<Task> {
    return this.request<Task>(`/tasks/${id}/status/`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async assignTask(id: string, assigned_to_id: string | null): Promise<Task> {
    return this.request<Task>(`/tasks/${id}/assign/`, {
      method: 'PATCH',
      body: JSON.stringify({ assigned_to_id }),
    });
  }

  async deleteTask(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/tasks/${id}/`, {
      method: 'DELETE',
    });
  }

  // Comments
  async listComments(taskId: string): Promise<TaskComment[]> {
    return this.request<TaskComment[]>(`/tasks/${taskId}/comments/`);
  }

  async createComment(taskId: string, comment: string): Promise<TaskComment> {
    return this.request<TaskComment>(`/tasks/${taskId}/comments/`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    });
  }

  async updateComment(commentId: string, comment: string): Promise<TaskComment> {
    return this.request<TaskComment>(`/comments/${commentId}/`, {
      method: 'PATCH',
      body: JSON.stringify({ comment }),
    });
  }

  async deleteComment(commentId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/comments/${commentId}/`, {
      method: 'DELETE',
    });
  }
}

export class DashboardApiService extends BaseApiClient {
  async getSummary(): Promise<DashboardSummary> {
    return this.request<DashboardSummary>('/dashboard/summary/');
  }

  async getTasks(): Promise<DashboardTasks> {
    return this.request<DashboardTasks>('/dashboard/tasks/');
  }
}

// Singleton instances for easy import
export const authApi = new AuthApiService();
export const userApi = new UserApiService();
export const clientApi = new ClientApiService();
export const taskApi = new TaskApiService();
export const dashboardApi = new DashboardApiService();
