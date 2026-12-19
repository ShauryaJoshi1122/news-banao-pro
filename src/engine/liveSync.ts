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
      localStorage.setItem(REMOTE_FEED_CACHE_KEY, JSON.stringify(feed));
      return { feed, updated: true };
    } catch {
      window.clearTimeout(timer);
      // Try next mirror URL
    }
  }

  return { feed: cached, updated: false };
}

export async function checkForAppUpdate(): Promise<{
  hasUpdate: boolean;
  remote: RemoteVersionInfo | null;
}> {
  // Skip OTA redirect during local Vite dev server testing
  if (
    window.location.port === '5173' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return { hasUpdate: false, remote: null };
  }

  try {
    const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { hasUpdate: false, remote: null };
    const remote = (await res.json()) as RemoteVersionInfo;
    const localId = getLocalBuildId();
    const isNewer = Boolean(remote.buildId && localId && remote.buildId > localId);
    return { hasUpdate: isNewer, remote };
  } catch {
    return { hasUpdate: false, remote: null };
  }
}

export async function applyAppUpdate(remoteUrl?: string): Promise<void> {
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg?.update();
    } catch {
      // ignore
    }
  }

  const target = remoteUrl || LIVE_SITE_URL;
  // If bundled inside Capacitor localhost WebView, navigate in-app to live GitHub Pages OTA bundle
  if (window.location.hostname === 'localhost' && window.location.protocol !== 'file:') {
    window.location.replace(target);
    return;
  }
  window.location.reload();
}
