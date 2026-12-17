const API_URL_KEY = 'news-banno-api-url-v1';
const AUTH_TOKEN_KEY = 'news-banno-auth-token-v1';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'user';
  status: 'approved' | 'pending' | 'blocked';
  plan: 'free' | 'pro';
  proExpiresAt: string | null;
  exportsCount: number;
}

export interface RemoteAppConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementColor: string;
  requireAdminApproval: boolean;
  forceWatermarkForFree: boolean;
  freeWatermarkText: string;
  minAppBuildId: string;
  otaLiveUrl: string;
  updatedAt: string;
}

export function getDefaultApiUrl(): string {
  if (import.meta.env.VITE_API_URL) return String(import.meta.env.VITE_API_URL);
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || /^192\.168\.|^10\.|^172\./.test(host)) {
    return `http://${host}:4000`;
  }
  return 'http://localhost:4000';
}

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(API_URL_KEY);
    return (saved && saved.trim()) || getDefaultApiUrl();
  } catch {
    return getDefaultApiUrl();
  }
}

export function setApiBaseUrl(url: string): void {
  const clean = url.trim().replace(/\/+$/, '');
  if (!clean) {
    localStorage.removeItem(API_URL_KEY);
  } else {
    localStorage.setItem(API_URL_KEY, clean);
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
  else localStorage.removeItem(AUTH_TOKEN_KEY);
}

async function reqJson<T>(path: string, opts: RequestInit = {}, token?: string | null): Promise<T> {
  const base = getApiBaseUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${path}`, { ...opts, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Server error (${res.status})`);
  }
  return data;
}

export async function fetchBootstrap(): Promise<{ appConfig: RemoteAppConfig } | null> {
  try {
    return await reqJson<{ appConfig: RemoteAppConfig }>('/api/public/bootstrap');
  } catch {
    return null;
  }
}

export async function loginWithEmail(email: string, password: string): Promise<{
  token: string;
  user: AppUser;
  appConfig: RemoteAppConfig;
}> {
  return reqJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function registerUserAccount(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{
  pending?: boolean;
  message?: string;
  token?: string;
  user: AppUser;
  appConfig: RemoteAppConfig;
}> {
  return reqJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchCurrentSession(token: string): Promise<{
  user: AppUser;
  appConfig: RemoteAppConfig;
}> {
  return reqJson('/api/auth/me', {}, token);
}

export async function reportUserActivity(
  token: string,
  type: 'video_exported' | 'template_used',
  detail: string
): Promise<void> {
  try {
    await reqJson(
      '/api/auth/activity',
      { method: 'POST', body: JSON.stringify({ type, detail }) },
      token
    );
  } catch {
    // non-fatal telemetry
  }
}
