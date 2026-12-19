import React, { useMemo, useState } from 'react';
import { Crown, FileText, Film, Heart, Sparkles, Star } from 'lucide-react';
import { CustomFrameItem, CustomZoneLayout, NewsCategory, ThemeVariantItem } from '../types';

const RECENT_THEMES_KEY = 'samachar-banao-recent-themes-v1';

interface Props {
  variants: ThemeVariantItem[];
  categories: NewsCategory[];
  favourites: string[];
  customFrames: CustomFrameItem[];
  isAdmin?: boolean;
  introEnabled: boolean;
  introMediaUrl: string | null;
  onToggleFavourite: (id: string) => void;
  onSelectTemplate: (variant: ThemeVariantItem) => void;
  onAddIntroVideo: (file: File) => void;
  onClearIntro: () => void;
  onApplyCustomFrame: (url: string, zones?: CustomZoneLayout | null) => void;
}

function loadRecentThemeIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const TemplateWireframeCard: React.FC<{
  item: ThemeVariantItem;
  indexLabel: string;
  isProBadge?: boolean;
  isFav: boolean;
  onToggleFav: () => void;
  onSelect: () => void;
}> = ({ item, indexLabel, isProBadge = false, isFav, onToggleFav, onSelect }) => {
  const v = item.layoutVariant;
  const isSplit = v === 'split-50' || v === 'dual-box' || v === 'reporter-split';
  const isStory = v === 'story-full' || v === 'right-story' || v === 'right-story-pip';
  const hasPip = v === 'pip-chroma' || v === 'right-story-pip';

  return (
    <div className="step2-tpl-card">
      <button type="button" className="step2-tpl-stage" onClick={onSelect}>
        {/* Top Bar */}
        <div
          style={{
            height: 14,
            background: `linear-gradient(90deg, #0b24a8, ${item.accentColor || '#1d4ed8'}, #0b24a8)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 5px',
          }}
        >
          <span
            style={{
              fontSize: 6,
              fontWeight: 800,
              color: '#fff',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '75%',
            }}
          >
            {item.topHeadline || 'BREAKING NEWS'}
          </span>
          <span style={{ fontSize: 5, fontWeight: 900, color: '#fde047' }}>LIVE</span>
        </div>

        {/* Center Green Visual Area */}
        <div
          style={{
            flex: 1,
            background: '#00ef00',
            display: 'flex',
            gap: 2,
            padding: 2,
            position: 'relative',
            minHeight: 0,
          }}
        >
          {isSplit ? (
            <>
              <div style={{ flex: 1, border: '1px solid rgba(255,255,255,0.65)', display: 'grid', placeItems: 'center' }}>
                <span style={{ fontSize: 10, fontWeight: 900, color: '#052e16', opacity: 0.7 }}>CAM 1</span>
              </div>
              <div style={{ flex: 1, border: '1px solid rgba(255,255,255,0.65)', display: 'grid', placeItems: 'center' }}>
                <span style={{ fontSize: 10, fontWeight: 900, color: '#052e16', opacity: 0.7 }}>CAM 2</span>
              </div>
            </>
          ) : isStory ? (
            <div style={{ flex: 1, display: 'flex', gap: 2 }}>
              {(v === 'right-story' || v === 'right-story-pip') && (
                <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
                  <span style={{ fontSize: 14, fontWeight: 900, color: '#051b05', letterSpacing: 1 }}>VISUAL</span>
                </div>
              )}
              <div
                style={{
                  width: v === 'story-full' ? '100%' : '46%',
                  background: `linear-gradient(135deg, ${item.accentColor || '#b91c1c'}, #1e1b4b)`,
                  color: '#fff',
                  padding: 4,
                  fontSize: 6,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                }}
              >
                {(item.storyBody || item.bottomHeadline).slice(0, 56)}
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', position: 'relative' }}>
              <span style={{ fontSize: 18, fontWeight: 900, color: '#051b05', letterSpacing: 1 }}>VISUAL</span>
              {hasPip && (
                <div
                  style={{
                    position: 'absolute',
                    right: 4,
                    bottom: 4,
                    width: 24,
                    height: 24,
                    border: '1.5px solid #1d4ed8',
                    background: 'rgba(15, 23, 42, 0.25)',
                  }}
                />
              )}
            </div>
          )}

          {v === 'pip-chroma' && (
            <span
              style={{
                position: 'absolute',
                left: 4,
                top: 4,
                background: '#dc2626',
                color: '#fff',
                fontSize: 5.5,
                fontWeight: 900,
                padding: '1px 4px',
                borderRadius: 2,
              }}
            >
              LOCATION
            </span>
          )}
        </div>

        {/* Lower Headline & Ticker */}
        <div
          style={{
            background: `linear-gradient(90deg, #0b24a8, ${item.bannerBg || '#1d4ed8'}, #0b24a8)`,
            color: '#fff',
            fontSize: 7.5,
            fontWeight: 800,
            textAlign: 'center',
            padding: '3px 4px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {item.bottomHeadline || 'आप अपनी खबर यहाँ लिखें'}
        </div>
        <div
          style={{
            background: '#ffffff',
            color: '#111827',
            fontSize: 5.5,
            fontWeight: 700,
            textAlign: 'center',
            padding: '1.5px 4px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          आप न्यूज़ बना सकेंगे चुटकियों में • SAMACHAR BANAO STUDIO
        </div>
      </button>

      {/* Card Footer */}
      <div className="step2-tpl-footer">
        <button
          type="button"
          className="step2-fav-btn"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          aria-label="Toggle Favorite"
        >
          <Heart
            size={16}
            color="#dc2626"
            fill={isFav ? '#dc2626' : 'transparent'}
          />
        </button>

        <button type="button" className="step2-tpl-name" onClick={onSelect}>
          {indexLabel}
        </button>

        {isProBadge ? (
          <Crown size={15} color="#d97706" />
        ) : (
          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#374151' }}>FREE</span>
        )}
      </div>
    </div>
  );
};

export const StepThemePicker: React.FC<Props> = ({
  variants,
  categories,
  favourites,
  customFrames,
  isAdmin = false,
  introEnabled,
  introMediaUrl,
  onToggleFavourite,
  onSelectTemplate,
  onAddIntroVideo,
  onClearIntro,
  onApplyCustomFrame,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [filterMode, setFilterMode] = useState<'all' | 'fav' | 'mine'>('all');
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentThemeIds());

  const handlePick = (v: ThemeVariantItem) => {
    setRecentIds((prev) => {
      const next = [v.id, ...prev.filter((id) => id !== v.id)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_THEMES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
    onSelectTemplate(v);
  };

  const recentVariants = useMemo(
    () =>
      recentIds
        .map((id) => variants.find((v) => v.id === id))
        .filter((v): v is ThemeVariantItem => Boolean(v)),
    [recentIds, variants]
  );

  const filteredVariants = useMemo(() => {
    return variants.filter((v) => {
      if (filterMode === 'fav' && !favourites.includes(v.id)) return false;
      if (selectedCategory !== 'ALL') {
        const cat = categories.find((c) => c.id === selectedCategory);
        if (cat && v.themeId !== cat.themeId && !v.category.toLowerCase().includes(cat.label.split(' ')[0].toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [variants, filterMode, favourites, selectedCategory, categories]);

  return (
    <div className="step2-picker-wrap">
      {/* Intro Video & Quick Filters (Matching Screenshot 2) */}
      <div className="step2-top-actions">
        <label className="step2-chip-btn" style={{ cursor: 'pointer' }}>
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              background: '#16a34a',
              display: 'inline-block',
              flexShrink: 0,
            }}
          />
          <Film size={14} color="#166534" />
          <span>{introEnabled && introMediaUrl ? 'Replace Intro Video' : 'Add Intro (only video)'}</span>
          <input
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onAddIntroVideo(f);
            }}
          />
        </label>
        {introEnabled && (
          <button type="button" className="step2-chip-btn" onClick={onClearIntro} style={{ color: '#b91c1c' }}>
            Remove Intro
          </button>
        )}
      </div>

      <div className="step2-top-actions">
        {(isAdmin || customFrames.length > 0) && (
          <button
            type="button"
            className={`step2-chip-btn ${filterMode === 'mine' ? 'active' : ''}`}
            onClick={() => setFilterMode((m) => (m === 'mine' ? 'all' : 'mine'))}
          >
            <FileText size={14} /> {isAdmin ? 'My Frame Templates' : 'Admin Frames'} ({customFrames.length})
          </button>
        )}
        <button
          type="button"
          className={`step2-chip-btn ${filterMode === 'fav' ? 'active' : ''}`}
          onClick={() => setFilterMode((m) => (m === 'fav' ? 'all' : 'fav'))}
        >
          <Star size={14} color="#d97706" fill={filterMode === 'fav' ? '#d97706' : 'none'} /> Favorite List ({favourites.length})
        </button>
      </div>

      {/* Category Select Row */}
      <div className="step2-cat-row">
        <span style={{ fontWeight: 700, fontSize: 15, color: '#1f2937' }}>Choose Category</span>
        <select
          className="step2-cat-select"
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            if (filterMode === 'mine') setFilterMode('all');
          }}
        >
          <option value="ALL">Select Category</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {/* My Template (Custom Uploaded Frames) */}
      {filterMode === 'mine' && (
        <div className="ui-card" style={{ marginBottom: 12 }}>
          <div className="ui-card-title">
            <span>My Custom Frame Templates</span>
          </div>
          {customFrames.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: '#6b7280' }}>
              No custom PNG frames saved yet. Upload frames in "My Frames" on the Home screen or via Change Frame → Custom PNG Overlay.
            </p>
          ) : (
            <div className="step2-grid">
              {customFrames.map((fr) => (
                <button
                  key={fr.id}
                  type="button"
                  className="step2-tpl-card"
                  style={{ padding: 6, cursor: 'pointer', textAlign: 'left' }}
                  onClick={() => onApplyCustomFrame(fr.url, fr.customZones)}
                >
                  <img
                    src={fr.url}
                    alt={fr.name}
                    style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'contain', background: '#111827', borderRadius: 6 }}
                  />
                  <div style={{ fontWeight: 700, fontSize: 12, marginTop: 4 }}>{fr.name}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recent Used Theme */}
      {filterMode === 'all' && recentVariants.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div className="step2-section-label">Recent Used Theme</div>
          <div className="step2-grid">
            {recentVariants.slice(0, 4).map((item, idx) => (
              <TemplateWireframeCard
                key={`rec-${item.id}`}
                item={item}
                indexLabel={item.title || `Template ${idx + 1}`}
                isFav={favourites.includes(item.id)}
                onToggleFav={() => onToggleFavourite(item.id)}
                onSelect={() => handlePick(item)}
              />
            ))}
          </div>
        </div>
      )}

      {/* All / Filtered Templates Grid */}
      {filterMode !== 'mine' && (
        <div>
          <div className="step2-section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              {filterMode === 'fav' ? 'Favorite Templates' : 'All Studio Templates'} ({filteredVariants.length})
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#6d28d9', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Sparkles size={12} /> Tap to apply
            </span>
          </div>

          {filteredVariants.length === 0 ? (
            <div className="ui-card" style={{ textAlign: 'center', padding: 24, color: '#6b7280' }}>
              No templates match this filter yet.
            </div>
          ) : (
            <div className="step2-grid">
              {filteredVariants.map((item, idx) => (
                <TemplateWireframeCard
                  key={item.id}
                  item={item}
                  indexLabel={`Template ${idx + 1}`}
                  isProBadge={idx % 3 !== 2}
                  isFav={favourites.includes(item.id)}
                  onToggleFav={() => onToggleFavourite(item.id)}
                  onSelect={() => handlePick(item)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
