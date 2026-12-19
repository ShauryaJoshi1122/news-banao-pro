import React, { useState } from 'react';
import {
  ChevronRight,
  Clock,
  CloudSun,
  Cpu,
  Flame,
  GraduationCap,
  Heart,
  Image,
  LayoutGrid,
  Menu,
  MoonStar,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Shapes,
  Siren,
  Smartphone,
  Sparkles,
  Sun,
  TrendingUp,
  Trophy,
  Vote,
  X,
} from 'lucide-react';
import {
  ALL_LANGUAGE_CODES,
  AppLanguageCode,
  detectTextLanguage,
  LANGUAGE_PACKS,
} from '../i18n/languages';
import { AspectRatio, NewsCategory, NewsProjectState, ThemeVariantItem } from '../types';
import { LayoutMiniPreview } from './ThemeDetailScreen';

const CATEGORY_VISUALS: Record<string, { bg: string; color: string; icon: React.ReactNode }> = {
  news: { bg: '#fee2e2', color: '#b91c1c', icon: <Newspaper size={18} /> },
  festivals: { bg: '#fef3c7', color: '#b45309', icon: <Sparkles size={18} /> },
  shorts: { bg: '#ede9fe', color: '#6d28d9', icon: <Smartphone size={18} /> },
  sports: { bg: '#dcfce7', color: '#15803d', icon: <Trophy size={18} /> },
  thumbnail: { bg: '#dbeafe', color: '#1d4ed8', icon: <Image size={18} /> },
  election: { bg: '#ffedd5', color: '#c2410c', icon: <Vote size={18} /> },
  weather: { bg: '#e0f2fe', color: '#0369a1', icon: <CloudSun size={18} /> },
  astrology: { bg: '#fae8ff', color: '#a21caf', icon: <MoonStar size={18} /> },
  business: { bg: '#ecfdf5', color: '#047857', icon: <TrendingUp size={18} /> },
  crime: { bg: '#ffe4e6', color: '#be123c', icon: <Siren size={18} /> },
  education: { bg: '#fef9c3', color: '#a16207', icon: <GraduationCap size={18} /> },
  tech: { bg: '#e0e7ff', color: '#4338ca', icon: <Cpu size={18} /> },
  viral: { bg: '#ffedd5', color: '#ea580c', icon: <Flame size={18} /> },
  devotional: { bg: '#fef3c7', color: '#92400e', icon: <Sun size={18} /> },
};

interface Props {
  categories: NewsCategory[];
  collections: { id: string; title: string; badge: string }[];
  variants: ThemeVariantItem[];
  favourites: string[];
  recentProject: NewsProjectState | null;
  lastSyncedAt: number | null;
  isSyncingTemplates: boolean;
  updateAvailable: boolean;
  announcementText?: string | null;
  announcementColor?: string;
  userName?: string;
  appLang: AppLanguageCode;
  onChangeAppLang: (code: AppLanguageCode) => void;
  defaultBrandName?: string;
  defaultBrandLogo?: string | null;
  onOpenBrandDefaults: () => void;
  onSyncTemplates: () => void;
  onApplyAppUpdate: () => void;
  onResumeProject: (proj: NewsProjectState) => void;
  onCreateQuick: (ratio: '16:9' | '9:16' | '1:1' | '4:5') => void;
  onToggleFavourite: (id: string) => void;
  onOpenTheme: (themeId: string, title: string) => void;
  onSelectVariant: (variant: ThemeVariantItem) => void;
  onOpenDrawer: () => void;
}

export const HomeScreen: React.FC<Props> = ({
  categories,
  collections,
  variants,
  favourites,
  recentProject,
  lastSyncedAt,
  isSyncingTemplates,
  updateAvailable,
  announcementText,
  announcementColor,
  userName,
  appLang,
  onChangeAppLang,
  defaultBrandName,
  defaultBrandLogo,
  onOpenBrandDefaults,
  onSyncTemplates,
  onApplyAppUpdate,
  onResumeProject,
  onCreateQuick,
  onToggleFavourite,
  onOpenTheme,
  onSelectVariant,
  onOpenDrawer,
}) => {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [ratioFilter, setRatioFilter] = useState<'ALL' | AspectRatio>('ALL');
  const [langFilter, setLangFilter] = useState<'ALL' | AppLanguageCode>('ALL');

  const pack = LANGUAGE_PACKS[appLang] || LANGUAGE_PACKS.en;
  const q = searchQuery.trim().toLowerCase();
  const filteredCategories = q
    ? categories.filter((c) => c.label.toLowerCase().includes(q))
    : showAllCategories
      ? categories
      : categories.slice(0, 8);

  const filteredVariants = variants.filter((v) => {
    const matchesRatio = ratioFilter === 'ALL' || v.aspectRatio === ratioFilter;
    if (!matchesRatio) return false;
    if (langFilter !== 'ALL') {
      const detected =
        (v.trendLanguage as AppLanguageCode | undefined) ||
        detectTextLanguage(`${v.title} ${v.bottomHeadline}`) ||
        'en';
      if (langFilter === 'mr') {
        const isDevanagari = detected === 'hi' || detected === 'mr';
        if (!isDevanagari && v.trendLanguage !== 'mr') return false;
      } else if (detected !== langFilter) {
        return false;
      }
    }
    if (!q) return true;
    return (
      (v.title || '').toLowerCase().includes(q) ||
      (v.subtitle || '').toLowerCase().includes(q) ||
      (v.category || '').toLowerCase().includes(q) ||
      (v.topHeadline || '').toLowerCase().includes(q) ||
      (v.bottomHeadline || '').toLowerCase().includes(q)
    );
  });

  return (
    <>
      <header className="nb-header">
        <button type="button" className="icon-btn mobile-menu-btn" onClick={onOpenDrawer} aria-label="Menu">
          <Menu size={22} />
        </button>
        <div className="nb-header-title">
          <div
            style={{
              width: 48,
              height: 26,
              borderRadius: 7,
              background: '#040a14',
              padding: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              flexShrink: 0,
            }}
          >
            <img
              src="./brand-logo.jpg"
              alt="Samachar Banao"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <span>Samachar Banao</span>
          <span
            className="desktop-only-flex"
            style={{
              alignItems: 'center',
              gap: 5,
              fontSize: 11,
              fontWeight: 700,
              color: '#166534',
              background: '#dcfce7',
              padding: '3px 9px',
              borderRadius: 999,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: 999, background: '#16a34a' }} />
            {pack.ui.studioReady}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <select
            aria-label="App Language"
            className="lang-select-pill"
            value={appLang}
            onChange={(e) => onChangeAppLang(e.target.value as AppLanguageCode)}
          >
            {ALL_LANGUAGE_CODES.map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_PACKS[code].shortLabel}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="icon-btn"
            onClick={onSyncTemplates}
            title="Refresh templates now"
            aria-label="Refresh templates"
          >
            <RefreshCw
              size={18}
              style={{
                animation: isSyncingTemplates ? 'spin 0.9s linear infinite' : undefined,
              }}
            />
          </button>
        </div>
      </header>

      <div className="scroll-body">
        <div className="scroll-inner">
        {updateAvailable && (
          <div
            className="ui-card"
            style={{
              background: '#7e2d40',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginBottom: 10,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>
              New app update available! Update directly without APK.
            </div>
            <button
              type="button"
              className="soft-pill-btn"
              style={{ background: '#ffffff', color: '#7e2d40', padding: '5px 12px', flexShrink: 0 }}
              onClick={onApplyAppUpdate}
            >
              Update Now
            </button>
          </div>
        )}

        {announcementText && (
          <div
            style={{
              background: announcementColor || '#7e2d40',
              color: '#ffffff',
              borderRadius: 10,
              padding: '8px 12px',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            {announcementText}
          </div>
        )}

        {/* Studio Quick-Launch Hero Banner */}
        {!q && (
          <div className="studio-hero">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#fde68a',
                  marginBottom: 4,
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: 999, background: '#ef4444' }} />
                {pack.ui.heroTag}
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.25 }}>
                {userName ? `${pack.ui.heroHeading} — ${userName.split(' ')[0]}` : pack.ui.heroHeading}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 2 }}>
                {variants.length} {pack.ui.heroSub}
              </div>
            </div>

            <div className="studio-hero-actions">
              <button type="button" className="hero-cta-primary" onClick={() => onCreateQuick('16:9')}>
                <Plus size={15} /> {pack.ui.blank169}
              </button>
              <button type="button" className="hero-cta-ghost" onClick={() => onCreateQuick('9:16')}>
                {pack.ui.reels916}
              </button>
              <button type="button" className="hero-cta-ghost" onClick={() => onCreateQuick('1:1')}>
                {pack.ui.square11}
              </button>
              <button type="button" className="hero-cta-ghost" onClick={() => onCreateQuick('4:5')}>
                {pack.ui.social45}
              </button>
              <button
                type="button"
                className="hero-cta-ghost"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={onOpenBrandDefaults}
              >
                {defaultBrandLogo && (
                  <img
                    src={defaultBrandLogo}
                    alt=""
                    style={{
                      width: 28,
                      height: 16,
                      borderRadius: 4,
                      background: '#040a14',
                      objectFit: 'contain',
                      padding: 1,
                    }}
                  />
                )}
                <span>{pack.ui.channelLabel}: {defaultBrandName || 'Logo'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Unified Search + Language Selector Row */}
        <div className="unified-filter-bar">
          <div className="search-bar-pro" style={{ flex: 1, marginBottom: 0, minWidth: 180 }}>
            <Search size={16} color="#8f8488" />
            <input
              type="text"
              placeholder={pack.ui.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: 13.5,
                color: 'var(--text)',
                minWidth: 0,
              }}
            />
            {searchQuery && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 24, height: 24 }}
                onClick={() => setSearchQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>
          <select
            aria-label="Filter Templates by Language"
            className="lang-select-pill"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'ALL' | AppLanguageCode)}
            style={{ maxWidth: 155, height: 40 }}
          >
            <option value="ALL">🌐 {pack.ui.allLanguages}</option>
            {ALL_LANGUAGE_CODES.map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_PACKS[code].nativeName}
              </option>
            ))}
          </select>
        </div>

        {/* Clean Format Filter Strip + Sync Status */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div className="zone-strip" style={{ flex: 1, minWidth: 200 }}>
            {(
              [
                { id: 'ALL', label: pack.ui.allFormats },
                { id: '16:9', label: '16:9 HD' },
                { id: '9:16', label: '9:16 Shorts' },
                { id: '1:1', label: '1:1 Square' },
                { id: '4:5', label: '4:5 Social' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`ui-pill ${ratioFilter === f.id ? 'active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => setRatioFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          {!q && (
            <span style={{ fontSize: 11, color: '#6e6367', fontWeight: 600 }}>
              1h auto-sync
              {lastSyncedAt
                ? ` • ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </span>
          )}
        </div>

        {/* Quick Resume Last Draft on Mobile */}
        {!q && recentProject && (
          <button
            type="button"
            className="ui-card"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              textAlign: 'left',
              cursor: 'pointer',
              background: '#f8ecef',
              borderColor: '#e2cdd4',
              marginBottom: 12,
            }}
            onClick={() => onResumeProject(recentProject)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: '#7e2d40',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Clock size={16} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: '#7e2d40' }}>
                  Continue: {recentProject.name}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: '#5d5155',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {recentProject.channel.name} • {recentProject.resolution}
                </div>
              </div>
            </div>
            <ChevronRight size={17} color="#7e2d40" />
          </button>
        )}

        {/* Today's Auto-Trending Templates Showcase */}
        {(() => {
          const trendingItems = filteredVariants.filter((v) => v.autoGenerated);
          if (trendingItems.length === 0) return null;
          return (
            <div style={{ marginBottom: 16 }}>
              <div className="section-head">
                <div className="section-label">
                  <span className="section-icon" style={{ background: '#ffedd5', color: '#ea580c' }}>
                    <Flame size={14} />
                  </span>
                  <span>Trending Today</span>
                  <span className="section-subbadge">Daily Fresh Topics</span>
                </div>
              </div>
              <div className="theme-row">
                {trendingItems.slice(0, 10).map((item) => {
                  const isFav = favourites.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="theme-card-v"
                      onClick={() => onSelectVariant(item)}
                    >
                      <button
                        type="button"
                        className="fav-heart-btn"
                        style={{ top: 10, right: 10, width: 25, height: 25 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavourite(item.id);
                        }}
                        aria-label="Toggle favourite"
                      >
                        <Heart
                          size={13}
                          fill={isFav ? '#ef4444' : 'transparent'}
                          color={isFav ? '#ef4444' : '#ffffff'}
                        />
                      </button>
                      <LayoutMiniPreview item={item} cardHeight={124} />
                      <div style={{ padding: '7px 5px 3px' }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: 'var(--text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            marginTop: 4,
                          }}
                        >
                          <span className="cat-count-badge" style={{ background: '#ffedd5', color: '#c2410c' }}>
                            {(item.trendLanguage || 'TREND').toUpperCase()} • {item.aspectRatio}
                          </span>
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--maroon)' }}>
                            Use →
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Categories Section */}
        <div className="section-head">
          <div className="section-label">
            <span className="section-icon">
              <LayoutGrid size={14} />
            </span>
            <span>{pack.ui.categoriesTitle}</span>
          </div>
        </div>

        <div className="cat-grid">
          {filteredCategories.map((cat) => {
            const vis = CATEGORY_VISUALS[cat.id];
            const catCount = variants.filter(
              (v) => v.category.toLowerCase() === cat.label.toLowerCase()
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                className="cat-card"
                onClick={() => onOpenTheme(cat.themeId, cat.label)}
              >
                <div
                  className="cat-thumb"
                  style={vis ? { background: vis.bg, color: vis.color } : undefined}
                >
                  {vis ? vis.icon : <Shapes size={18} />}
                </div>
                <span className="cat-name">{cat.label}</span>
                {catCount > 0 && <span className="cat-count-badge">{catCount}</span>}
                <ChevronRight size={16} color="#8f8488" />
              </button>
            );
          })}
        </div>

        {!q && (
          <div className="center-pill-wrap">
            <button
              type="button"
              className="soft-pill-btn"
              onClick={() => setShowAllCategories((v) => !v)}
            >
              {showAllCategories ? pack.ui.showLess : `${pack.ui.seeAll} (${categories.length})`}
            </button>
          </div>
        )}

        {/* Empty State when no Admin Live Templates are published yet */}
        {filteredVariants.length === 0 && (
          <div className="ui-card" style={{ textAlign: 'center', padding: 24, marginBottom: 14 }}>
            <Sparkles size={26} color="#7e2d40" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 4 }}>
              {variants.length === 0 ? 'No Live Templates Published Yet' : 'No Matching Templates Found'}
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '0 0 12px', lineHeight: 1.45 }}>
              {variants.length === 0
                ? 'Templates published by Admin will appear here automatically. You can refresh sync or start a clean blank bulletin.'
                : 'Try clearing search/format filters or refresh templates from server.'}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="ui-btn" onClick={onSyncTemplates} disabled={isSyncingTemplates}>
                <RefreshCw size={14} className={isSyncingTemplates ? 'spin' : undefined} />
                {isSyncingTemplates ? 'Syncing...' : 'Refresh Templates'}
              </button>
              <button type="button" className="ui-btn primary" onClick={() => onCreateQuick('16:9')}>
                <Plus size={14} /> Blank Bulletin (16:9)
              </button>
            </div>
          </div>
        )}

        {/* Theme Sections (Populated strictly from Live Admin Templates) */}
        {collections.map((col) => {
          const items = filteredVariants.filter((v) => v.themeId === col.id);
          if (items.length === 0) return null;
          return (
            <div key={col.id} style={{ marginBottom: 14 }}>
              <div className="section-head">
                <div className="section-label">
                  <span className="section-icon">
                    <Sparkles size={14} />
                  </span>
                  <span>{col.title}</span>
                  <span className="section-subbadge">{col.badge}</span>
                </div>
                <button
                  type="button"
                  className="maroon-pill-btn"
                  onClick={() => onOpenTheme(col.id, col.title)}
                >
                  {pack.ui.seeAll}
                </button>
              </div>

              <div className="theme-row">
                {items.map((item) => {
                  const isFav = favourites.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="theme-card-v"
                      onClick={() => onSelectVariant(item)}
                    >
                      <button
                        type="button"
                        className="fav-heart-btn"
                        style={{ top: 10, right: 10, width: 25, height: 25 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavourite(item.id);
                        }}
                        aria-label="Toggle favourite"
                      >
                        <Heart
                          size={13}
                          fill={isFav ? '#ef4444' : 'transparent'}
                          color={isFav ? '#ef4444' : '#ffffff'}
                        />
                      </button>

                      <LayoutMiniPreview item={item} cardHeight={124} />

                      <div style={{ padding: '7px 5px 3px' }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: 'var(--text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            marginTop: 4,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: 'var(--maroon)',
                              background: 'var(--maroon-soft)',
                              padding: '2px 6px',
                              borderRadius: 999,
                            }}
                          >
                            {item.aspectRatio}
                          </span>
                          <span
                            style={{
                              fontSize: 10.5,
                              color: 'var(--muted)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.category}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </>
  );
};
