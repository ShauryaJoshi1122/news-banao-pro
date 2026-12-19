import { NEWS_CATEGORIES, THEME_COLLECTIONS, THEME_VARIANTS } from '../templates/presets';
import { NewsCategory, ThemeVariantItem } from '../types';
import { getApiBaseUrl } from './apiClient';

export const LIVE_SITE_URL = 'https://shauryajoshi1122.github.io/news-banao-pro/';
export const VERSION_URL = `${LIVE_SITE_URL}version.json`;
export function getTemplatesFeedUrls(): string[] {
  return [
    `${getApiBaseUrl()}/api/public/templates`,
    `${LIVE_SITE_URL}templates-feed.json`,
    'https://raw.githubusercontent.com/ShauryaJoshi1122/news-banao-pro/main/public/templates-feed.json',
    './templates-feed.json',
  ];
}

export const ONE_HOUR_MS = 60 * 60 * 1000;
const REMOTE_FEED_CACHE_KEY = 'news-banno-remote-feed-v2';

export interface RemoteTemplatesFeed {
  version: string;
  refreshIntervalMinutes?: number;
  lastSyncedAt: number;
  collections?: { id: string; title: string; badge: string }[];
  categories?: NewsCategory[];
  templates: ThemeVariantItem[];
}

export interface RemoteVersionInfo {
  appName: string;
  buildId: string;
  liveUrl: string;
}

export function getLocalBuildId(): string {
  return typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';
}

export function loadCachedRemoteFeed(): RemoteTemplatesFeed | null {
  try {
    const raw = localStorage.getItem(REMOTE_FEED_CACHE_KEY);
    return raw ? (JSON.parse(raw) as RemoteTemplatesFeed) : null;
  } catch {
    return null;
  }
}

export function mergeWithBundledTemplates(remote: RemoteTemplatesFeed | null): {
  categories: NewsCategory[];
  collections: { id: string; title: string; badge: string }[];
  variants: ThemeVariantItem[];
} {
  if (!remote) {
    return {
      categories: NEWS_CATEGORIES,
      collections: THEME_COLLECTIONS,
      variants: THEME_VARIANTS,
    };
  }

  const mergeById = <T extends { id: string }>(base: T[], incoming?: T[]): T[] => {
    if (!incoming || incoming.length === 0) return base;
    const map = new Map<string, T>();
    for (const item of base) map.set(item.id, item);
    for (const item of incoming) map.set(item.id, item);
    return Array.from(map.values());
  };

  return {
    categories: mergeById(NEWS_CATEGORIES, remote.categories),
    collections: mergeById(THEME_COLLECTIONS, remote.collections),
    variants: remote.templates,
  };
}

export async function syncRemoteTemplates(force = false): Promise<{
  feed: RemoteTemplatesFeed | null;
  updated: boolean;
}> {
  const cached = loadCachedRemoteFeed();
  const intervalMs = Math.max(5 * 60 * 1000, (cached?.refreshIntervalMinutes ?? 60) * 60 * 1000);
  if (!force && cached && Date.now() - cached.lastSyncedAt < intervalMs) {
    return { feed: cached, updated: false };
  }

  for (const baseUrl of getTemplatesFeedUrls()) {
    const ac = new AbortController();
    const timer = window.setTimeout(() => ac.abort(), 5000);
    try {
      const url = force
        ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}t=${Date.now()}`
        : baseUrl;
      const res = await fetch(url, {
        cache: force ? 'no-store' : 'no-cache',
        signal: ac.signal,
      });
      window.clearTimeout(timer);
      if (!res.ok) continue;
      const json = (await res.json()) as Partial<RemoteTemplatesFeed>;
      if (!Array.isArray(json.templates)) continue;

      const feed: RemoteTemplatesFeed = {
        version: json.version ?? String(Date.now()),
        refreshIntervalMinutes: json.refreshIntervalMinutes ?? 60,
        lastSyncedAt: Date.now(),
        collections: Array.isArray(json.collections) ? json.collections : [],
        categories: Array.isArray(json.categories) ? json.categories : [],
        templates: json.templates,
      };
      try {
        localStorage.setItem(REMOTE_FEED_CACHE_KEY, JSON.stringify(feed));
      } catch {
        // ignore storage quota errors on smaller devices
      }
      return { feed, updated: true };
    } catch {
      window.clearTimeout(timer);
      // Try next mirror URL
    }
  }

  return { feed: cached, updated: false };
}

const OTA_ATTEMPT_KEY = 'nb_ota_attempted_v2';
const OTA_COOLDOWN_MS = 30 * 60 * 1000;

function hasAttemptedOta(remoteBuildId: string): boolean {
  try {
    const raw = sessionStorage.getItem(OTA_ATTEMPT_KEY) || localStorage.getItem(OTA_ATTEMPT_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { buildId?: string; ts?: number };
    if (parsed.buildId === remoteBuildId) return true;
    if (typeof parsed.ts === 'number' && Date.now() - parsed.ts < OTA_COOLDOWN_MS) {
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

function markAttemptedOta(remoteBuildId?: string): void {
  const rec = JSON.stringify({ buildId: remoteBuildId || String(Date.now()), ts: Date.now() });
  try {
    sessionStorage.setItem(OTA_ATTEMPT_KEY, rec);
  } catch {
    // ignore
  }
  try {
    localStorage.setItem(OTA_ATTEMPT_KEY, rec);
  } catch {
    // ignore
  }
}

export async function checkForAppUpdate(manual = false): Promise<{
  hasUpdate: boolean;
  remote: RemoteVersionInfo | null;
}> {
  const isLocalhost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  // Skip automatic checks during local Vite dev server testing or inside Capacitor APK bundle
  if (window.location.port === '5173' && isLocalhost) {
    return { hasUpdate: false, remote: null };
  }

  try {
    const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { hasUpdate: false, remote: null };
    const remote = (await res.json()) as RemoteVersionInfo;
    const localId = getLocalBuildId();
    const isNewer = Boolean(remote.buildId && localId && remote.buildId > localId);
    if (!isNewer) return { hasUpdate: false, remote };
    if (!manual && hasAttemptedOta(remote.buildId)) {
      return { hasUpdate: false, remote };
    }
    return { hasUpdate: true, remote };
  } catch {
    return { hasUpdate: false, remote: null };
  }
}

export async function applyAppUpdate(remoteUrl?: string, remoteBuildId?: string): Promise<void> {
  markAttemptedOta(remoteBuildId);

  if ('caches' in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {
      // ignore
    }
  }

  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    } catch {
      // ignore
    }
  }

  const stamp = encodeURIComponent(remoteBuildId || String(Date.now()));
  const baseTarget = remoteUrl || LIVE_SITE_URL;
  const sep = baseTarget.includes('?') ? '&' : '?';

  // If bundled inside Capacitor localhost WebView, navigate cleanly once to cache-busted live bundle
  if (window.location.hostname === 'localhost' && window.location.protocol !== 'file:') {
    window.location.replace(`${baseTarget}${sep}ota=${stamp}`);
    return;
  }

  const url = new URL(window.location.href);
  url.searchParams.set('ota', stamp);
  window.location.replace(url.toString());
}
