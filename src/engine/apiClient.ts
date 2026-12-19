const API_URL_KEY = 'news-banno-api-url-v1';
const AUTH_TOKEN_KEY = 'news-banno-auth-token-v1';
const AUTH_USER_KEY = 'news-banno-auth-user-v1';
const APP_CONFIG_KEY = 'news-banno-app-config-v1';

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

export const DEFAULT_PUBLIC_API_URL = 'https://raspberrypi.taila18962.ts.net:8443';

export function getDefaultApiUrl(): string {
  if (import.meta.env.VITE_API_URL) return String(import.meta.env.VITE_API_URL);
  return DEFAULT_PUBLIC_API_URL;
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
  else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  }
}

export function getCachedAuthUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? (JSON.parse(raw) as AppUser) : null;
  } catch {
    return null;
  }
}

export function setCachedAuthUser(user: AppUser | null): void {
  try {
    if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedAppConfig(): RemoteAppConfig | null {
  try {
    const raw = localStorage.getItem(APP_CONFIG_KEY);
    return raw ? (JSON.parse(raw) as RemoteAppConfig) : null;
  } catch {
    return null;
  }
}

export function setCachedAppConfig(cfg: RemoteAppConfig | null): void {
  try {
    if (cfg) localStorage.setItem(APP_CONFIG_KEY, JSON.stringify(cfg));
    else localStorage.removeItem(APP_CONFIG_KEY);
  } catch {
    // ignore storage quota errors
  }
}

async function reqJson<T>(path: string, opts: RequestInit = {}, token?: string | null): Promise<T> {
  const base = getApiBaseUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let lastErr: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const ac = new AbortController();
    const timer = window.setTimeout(() => ac.abort(), 7500);
    try {
      const res = await fetch(`${base}${path}`, { ...opts, headers, signal: opts.signal ?? ac.signal });
      window.clearTimeout(timer);
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < 2) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      const data = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Server error (${res.status})`);
      }
      return data;
    } catch (err) {
      window.clearTimeout(timer);
      lastErr = err instanceof Error ? err : new Error('Network error');
      if (attempt < 2 && /network|fetch|abort|502|503|504/i.test(lastErr.message)) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      throw lastErr;
    }
  }
  throw lastErr || new Error('Server error');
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
