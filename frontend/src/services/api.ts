import axios from 'axios';
import type {
  AuthResponse,
  User,
  DashboardData,
  SmokingRecord,
  PaginatedRecords,
  Goals,
  DailyStat,
  WeeklyStat,
  MonthlyComparison,
  GamificationData,
  Notification,
  EducationalContent,
  FinanceData,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor: adiciona token JWT em todas as requisições autenticadas
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: redireciona para login se token expirar
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// --- Autenticação ---
export const authApi = {
  register: (data: {
    name: string;
    email: string;
    password: string;
    cigarettesPerPack?: number;
    pricePerPack?: number;
  }) => api.post<AuthResponse>('/auth/register', data),

  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),

  logout: () => api.post('/auth/logout'),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }),

  getProfile: () => api.get<User>('/auth/profile'),

  updateProfile: (data: Partial<User>) => api.put<User>('/auth/profile', data),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/auth/change-password', { currentPassword, newPassword }),
};

// --- Dashboard ---
export const dashboardApi = {
  get: () => api.get<DashboardData>('/dashboard'),
};

// --- Registros ---
export const recordsApi = {
  create: (smokedAt?: string, notes?: string) =>
    api.post<SmokingRecord>('/records', { smokedAt, notes }),

  list: (page = 1, limit = 20) =>
    api.get<PaginatedRecords>('/records', { params: { page, limit } }),

  update: (id: number, data: { smokedAt?: string; notes?: string }) =>
    api.put<SmokingRecord>(`/records/${id}`, data),

  delete: (id: number) => api.delete(`/records/${id}`),
};

// --- Metas ---
export const goalsApi = {
  get: () => api.get<Goals>('/goals'),
  update: (data: Partial<Goals>) => api.put<Goals>('/goals', data),
};

// --- Estatísticas ---
export const statsApi = {
  daily: (days = 30) => api.get<DailyStat[]>('/stats/daily', { params: { days } }),
  weekly: (weeks = 12) => api.get<WeeklyStat[]>('/stats/weekly', { params: { weeks } }),
  monthlyComparison: () => api.get<MonthlyComparison>('/stats/monthly-comparison'),
  trend: () => api.get('/stats/trend'),
};

// --- Gamificação ---
export const gamificationApi = {
  get: () => api.get<GamificationData>('/gamification'),
};

// --- Notificações ---
export const notificationsApi = {
  list: (unreadOnly = false) =>
    api.get<Notification[]>('/notifications', { params: { unread: unreadOnly } }),

  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count'),

  markAsRead: (id: number) => api.put(`/notifications/${id}/read`),

  markAllAsRead: () => api.put('/notifications/read-all'),

  createReminder: (title: string, message: string, scheduledAt?: string) =>
    api.post('/notifications/reminder', { title, message, scheduledAt }),

  motivational: () => api.post('/notifications/motivational'),
};

// --- Educação ---
export const educationApi = {
  getAll: () => api.get<Record<string, EducationalContent[]>>('/education'),
  getByCategory: (category: string) =>
    api.get<EducationalContent[]>('/education', { params: { category } }),
};

// --- Financeiro ---
export const financeApi = {
  get: () => api.get<FinanceData>('/finance'),
};

export default api;
