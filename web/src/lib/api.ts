const BASE_URL = '/api';
const ADMIN_TOKEN = import.meta.env.VITE_ADMIN_TOKEN ?? 'dev-token';

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
  });
  if (!res.ok) {
    throw new Error(`API 오류: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface MetricsResponse {
  totalUsers: number;
  mrrCents: number;
  paymentSuccessRate: number;
  activeUsers7d: number;
  recentSignups: RecentUser[];
  recentPayments: RecentPayment[];
}

export interface RecentUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface RecentPayment {
  id: string;
  amount_cents: number;
  currency: string;
  status: string;
  created_at: string;
  user_name: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'canceled';
  created_at: string;
}

export interface Subscription {
  id: string;
  plan: 'free' | 'pro' | 'enterprise';
  status: 'trialing' | 'active' | 'canceled';
  started_at: string;
  canceled_at: string | null;
}

export interface Payment {
  id: string;
  amount_cents: number;
  currency: string;
  status: 'succeeded' | 'failed' | 'refunded';
  created_at: string;
}

export interface UsageSummary {
  feature: string;
  total: number;
  last_at: string;
}

export interface UserDetailResponse {
  user: User;
  subscriptions: Subscription[];
  payments: Payment[];
  recentUsage: UsageSummary[];
}

export const api = {
  getMetrics: () => apiFetch<MetricsResponse>('/metrics'),
  getUsers: () => apiFetch<{ users: User[] }>('/users'),
  getUserDetail: (id: string) => apiFetch<UserDetailResponse>(`/users/${id}`),
};
