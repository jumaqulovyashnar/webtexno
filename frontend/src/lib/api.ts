/**
 * Yagona API klient.
 * - Access token har so'rovga qo'shiladi; 401 bo'lsa refresh bitta marta (single-flight) bajariladi.
 * - Bir vaqtda ketgan bir xil GET so'rovlar birlashtiriladi (StrictMode / qayta render dublikatlari yo'q).
 * - DRF xatolari ({detail}, {non_field_errors}, {field: [..]}) o'qiladi va ApiError ga aylantiriladi.
 */
import type {
  AuthResponse,
  Client,
  ClientPayload,
  DashboardSummary,
  DashboardTasks,
  MessageResponse,
  Paginated,
  QueryParams,
  RegisterPayload,
  Task,
  TaskComment,
  TaskPayload,
  TaskStatus,
  User,
  UserPayload,
  UserShort,
} from '@/types';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

// ---------------- Xatolar ----------------

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const firstMessage = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return firstMessage(value[0]);
  if (value && typeof value === 'object') return firstMessage(Object.values(value)[0]);
  return undefined;
};

function toApiError(status: number, body: unknown): ApiError {
  const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors' || key === 'code' || key === 'messages') continue;
    const msg = firstMessage(value);
    if (msg) fieldErrors[key] = msg;
  }
  const message =
    firstMessage(data.detail) ||
    firstMessage(data.non_field_errors) ||
    Object.values(fieldErrors)[0] ||
    (status >= 500 ? 'Serverda xatolik yuz berdi. Keyinroq urinib ko‘ring.' : `So‘rov bajarilmadi (${status})`);
  return new ApiError(message, status, fieldErrors);
}

export const errorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : 'Noma’lum xatolik yuz berdi';

// ---------------- Tokenlar ----------------

const isBrowser = () => typeof window !== 'undefined';

export const tokens = {
  get access() {
    return isBrowser() ? localStorage.getItem(ACCESS_KEY) : null;
  },
  get refresh() {
    return isBrowser() ? localStorage.getItem(REFRESH_KEY) : null;
  },
  set(access: string, refresh?: string) {
    if (!isBrowser()) return;
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    if (!isBrowser()) return;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
  /** Eski versiyalardan qolgan barcha keraksiz kalitlarni (current_user, tasks_view va h.k.) o'chiradi */
  purgeLegacy() {
    if (!isBrowser()) return;
    Object.keys(localStorage)
      .filter((key) => key !== ACCESS_KEY && key !== REFRESH_KEY)
      .forEach((key) => localStorage.removeItem(key));
  },
};

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler;
};

let refreshing: Promise<boolean> | null = null;

function refreshTokens(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return Promise.resolve(false);
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const data = await res.json();
        tokens.set(data.access, data.refresh);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

// ---------------- So'rov ----------------

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  query?: QueryParams;
  auth?: boolean;
}

const inflight = new Map<string, Promise<unknown>>();

function buildUrl(path: string, query?: QueryParams): string {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.append(key, String(value));
  });
  const qs = params.toString();
  return `${API_URL}${path}${qs ? `?${qs}` : ''}`;
}

async function send<T>(method: Method, url: string, { body, auth = true }: RequestOptions, retry = true): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const access = auth ? tokens.access : null;
  if (access) headers.Authorization = `Bearer ${access}`;

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError('Serverga ulanib bo‘lmadi. Internet yoki backend ishlayotganini tekshiring.', 0);
  }

  if (res.status === 401 && auth) {
    if (retry && (await refreshTokens())) return send<T>(method, url, { body, auth }, false);
    tokens.clear();
    onSessionExpired?.();
  }

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (!res.ok) throw toApiError(res.status, data);
  return data as T;
}

function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const url = buildUrl(path, options.query);
  if (method !== 'GET') return send<T>(method, url, options);

  const key = `${tokens.access ?? ''}|${url}`;
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;
  const promise = send<T>(method, url, options).finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

// ---------------- Endpointlar ----------------

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/auth/login/', { body: { email, password }, auth: false }),
  register: (payload: RegisterPayload) =>
    request<AuthResponse>('POST', '/auth/register/', { body: payload, auth: false }),
  me: () => request<User>('GET', '/auth/me/'),
  logout: (refresh: string) => request<MessageResponse>('POST', '/auth/logout/', { body: { refresh } }),
};

export const usersApi = {
  list: (query?: QueryParams) => request<User[]>('GET', '/users/', { query }),
  get: (id: string) => request<User>('GET', `/users/${id}/`),
  create: (payload: UserPayload) => request<User>('POST', '/users/', { body: payload }),
  update: (id: string, payload: UserPayload) => request<User>('PATCH', `/users/${id}/`, { body: payload }),
  deactivate: (id: string) => request<User>('DELETE', `/users/${id}/`),
  setStatus: (id: string, is_active: boolean) =>
    request<User>('PATCH', `/users/${id}/status/`, { body: { is_active } }),
  assignees: () => request<UserShort[]>('GET', '/users/assignees/'),
};

export const clientsApi = {
  list: (query?: QueryParams) => request<Paginated<Client>>('GET', '/clients/', { query }),
  get: (id: string) => request<Client>('GET', `/clients/${id}/`),
  create: (payload: ClientPayload) => request<Client>('POST', '/clients/', { body: payload }),
  update: (id: string, payload: Partial<ClientPayload>) =>
    request<Client>('PATCH', `/clients/${id}/`, { body: payload }),
  remove: (id: string) => request<MessageResponse>('DELETE', `/clients/${id}/`),
};

export const tasksApi = {
  list: (query?: QueryParams) => request<Paginated<Task>>('GET', '/tasks/', { query }),
  get: (id: string) => request<Task>('GET', `/tasks/${id}/`),
  create: (payload: TaskPayload) => request<Task>('POST', '/tasks/', { body: payload }),
  update: (id: string, payload: Partial<TaskPayload>) => request<Task>('PATCH', `/tasks/${id}/`, { body: payload }),
  remove: (id: string) => request<MessageResponse>('DELETE', `/tasks/${id}/`),
  setStatus: (id: string, status: TaskStatus) => request<Task>('PATCH', `/tasks/${id}/status/`, { body: { status } }),
  assign: (id: string, assigned_to_id: string | null) =>
    request<Task>('PATCH', `/tasks/${id}/assign/`, { body: { assigned_to_id } }),
};

export const commentsApi = {
  list: (taskId: string) => request<TaskComment[]>('GET', `/tasks/${taskId}/comments/`),
  create: (taskId: string, comment: string) =>
    request<TaskComment>('POST', `/tasks/${taskId}/comments/`, { body: { comment } }),
  update: (id: string, comment: string) => request<TaskComment>('PATCH', `/comments/${id}/`, { body: { comment } }),
  remove: (id: string) => request<MessageResponse>('DELETE', `/comments/${id}/`),
};

export const dashboardApi = {
  summary: () => request<DashboardSummary>('GET', '/dashboard/summary/'),
  tasks: () => request<DashboardTasks>('GET', '/dashboard/tasks/'),
};
