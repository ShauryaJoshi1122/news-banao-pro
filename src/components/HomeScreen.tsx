import React, { useState } from 'react';
import { ChevronRight, Clock, Heart, LayoutGrid, Menu, Search, Shapes, Sparkles, X } from 'lucide-react';
import { NEWS_CATEGORIES, THEME_COLLECTIONS, THEME_VARIANTS } from '../templates/presets';
import { STOCK_SCENES } from '../templates/stockScenes';
import { NewsProjectState, ThemeVariantItem } from '../types';

interface Props {
  favourites: string[];
  recentProject: NewsProjectState | null;
  onResumeProject: (proj: NewsProjectState) => void;
  onToggleFavourite: (id: string) => void;
  onOpenTheme: (themeId: string, title: string) => void;
  onSelectVariant: (variant: ThemeVariantItem) => void;
  onOpenDrawer: () => void;
}

export const HomeScreen: React.FC<Props> = ({
  favourites,
  recentProject,
  onResumeProject,
  onToggleFavourite,
  onOpenTheme,
  onSelectVariant,
  onOpenDrawer,
}) => {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const q = searchQuery.trim().toLowerCase();
  const filteredCategories = q
    ? NEWS_CATEGORIES.filter((c) => c.label.toLowerCase().includes(q))
    : showAllCategories
      ? NEWS_CATEGORIES
      : NEWS_CATEGORIES.slice(0, 8);

  const filteredVariants = q
    ? THEME_VARIANTS.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.subtitle.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.topHeadline.toLowerCase().includes(q)
      )
    : THEME_VARIANTS;

  return (
    <>
      <header className="nb-header">
        <button type="button" className="icon-btn" onClick={onOpenDrawer} aria-label="Menu">
          <Menu size={22} />
        </button>
        <div className="nb-header-title">News Banno Pro</div>
        <div style={{ width: 36 }} />
      </header>

      <div className="scroll-body">
        {/* Quick Search Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 11,
            padding: '7px 11px',
            marginBottom: 12,
            boxShadow: 'var(--shadow)',
          }}
        >
          <Search size={16} color="#8f8488" />
          <input
            type="text"
            placeholder="Search news templates, Shorts, Sports, Hindi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 13,
              color: 'var(--text)',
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

        {/* Categories Section */}
        <div className="section-head">
          <div className="section-label">
            <span className="section-icon">
              <LayoutGrid size={14} />
            </span>
            <span>Categories</span>
          </div>
        </div>

        <div className="cat-grid">
          {filteredCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="cat-card"
              onClick={() => onOpenTheme(cat.themeId, cat.label)}
            >
              <div className="cat-thumb">
                <Shapes size={20} />
              </div>
              <span className="cat-name">{cat.label}</span>
              <ChevronRight size={16} color="#8f8488" />
            </button>
          ))}
        </div>

        {!q && (
          <div className="center-pill-wrap">
            <button
              type="button"
              className="soft-pill-btn"
              onClick={() => setShowAllCategories((v) => !v)}
            >
              {showAllCategories ? 'Show Less' : `See All ${NEWS_CATEGORIES.length}`}
            </button>
          </div>
        )}

        {/* Theme Sections (Theme 53, Theme-41, Festival & Frames) */}
        {THEME_COLLECTIONS.map((col) => {
          const items = filteredVariants.filter((v) => v.themeId === col.id);
          if (q && items.length === 0) return null;
          return (
            <div key={col.id} style={{ marginBottom: 14 }}>
              <div className="section-head">
                <div className="section-label">
                  <span className="section-icon">
                    <Sparkles size={14} />
                  </span>
                  <span>{col.title}</span>
                </div>
                <button
                  type="button"
                  className="maroon-pill-btn"
                  onClick={() => onOpenTheme(col.id, col.title)}
                >
                  See All
                </button>
              </div>

              <div className="theme-row">
                {items.map((item) => {
                  const isFav = favourites.includes(item.id);
                  return (
                    <div key={item.id} className="theme-card-v">
                      <button
                        type="button"
                        className="fav-heart-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavourite(item.id);
                        }}
                        aria-label="Toggle favourite"
                      >
                        <Heart
                          size={15}
                          fill={isFav ? '#ef4444' : 'transparent'}
                          color={isFav ? '#ef4444' : '#ffffff'}
                        />
                      </button>

                      <div
                        className="theme-card-v-inner"
                        style={{
                          background: item.previewBg,
                          position: 'relative',
                          overflow: 'hidden',
                        }}
                        onClick={() => onSelectVariant(item)}
                      >
                        {item.sceneKey && (
                          <img
                            src={STOCK_SCENES[item.sceneKey]}
                            alt=""
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              opacity: 0.9,
                            }}
                          />
                        )}
                        <div
                          style={{
                            position: 'relative',
                            zIndex: 1,
                            background: 'rgba(255,255,255,0.94)',
                            color: '#111827',
                            padding: '5px 6px',
                            borderRadius: 5,
                            fontSize: 8.5,
                            fontWeight: 900,
                            lineHeight: 1.25,
                            marginRight: 24,
                          }}
                        >
                          {item.topHeadline.slice(0, 40)}
                        </div>

                        <div
                          style={{
                            position: 'relative',
                            zIndex: 1,
                            alignSelf: 'flex-start',
                            background: 'rgba(17,24,39,0.88)',
                            color: '#facc15',
                            fontSize: 8,
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: 4,
                          }}
                        >
                          {item.aspectRatio} • {item.category.toUpperCase()}
                        </div>

                        <div
                          style={{
                            position: 'relative',
                            zIndex: 1,
                            background: item.accentColor,
                            color: '#ffffff',
                            padding: '6px 7px',
                            borderRadius: 5,
                            fontSize: 8.5,
                            fontWeight: 800,
                            lineHeight: 1.25,
                          }}
                        >
                          {item.bottomHeadline.slice(0, 44)}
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
    </>
  );
};
