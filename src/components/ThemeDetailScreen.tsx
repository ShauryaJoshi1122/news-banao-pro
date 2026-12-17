import React, { useState } from 'react';
import { ArrowLeft, Heart } from 'lucide-react';
import { THEME_VARIANTS } from '../templates/presets';
import { AspectRatio, ThemeVariantItem } from '../types';

interface Props {
  themeId: string;
  title: string;
  favourites: string[];
  onBack: () => void;
  onToggleFavourite: (id: string) => void;
  onSelectVariant: (variant: ThemeVariantItem) => void;
}

export const LayoutMiniPreview: React.FC<{ item: ThemeVariantItem }> = ({ item }) => {
  const v = item.layoutVariant;
  return (
    <div className="layout-tile-screen" style={{ background: item.previewBg }}>
      {/* Top strip */}
      <div
        style={{
          background: item.accentColor,
          padding: '3px 6px',
          fontSize: 7.5,
          fontWeight: 900,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {item.topHeadline.slice(0, 34)}
        </span>
      </div>

      {/* Middle body matching screenshot 2 */}
      <div style={{ flex: 1, padding: 4, display: 'flex', gap: 3, minHeight: 0 }}>
        {v === 'story-full' && (
          <div
            style={{
              flex: 1,
              background: '#b91c1c',
              borderRadius: 4,
              padding: 5,
              fontSize: 6.5,
              lineHeight: 1.3,
              display: 'flex',
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            {item.storyBody?.slice(0, 95)}
          </div>
        )}

        {(v === 'split-50' || v === 'dual-box' || v === 'reporter-split') && (
          <>
            <div
              style={{
                flex: v === 'reporter-split' ? 0.65 : 1,
                background: '#334155',
                borderRadius: 3,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: 3,
              }}
            >
              {v !== 'split-50' && (
                <div style={{ background: '#dc2626', fontSize: 6, fontWeight: 800, padding: '1px 3px' }}>
                  {v === 'dual-box' ? 'TYPE TEXT HERE' : 'NAME HERE'}
                </div>
              )}
            </div>
            <div
              style={{
                flex: 1,
                background: '#1e293b',
                borderRadius: 3,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: 3,
              }}
            >
              {v === 'dual-box' && (
                <div style={{ background: '#dc2626', fontSize: 6, fontWeight: 800, padding: '1px 3px' }}>
                  TYPE TEXT HERE
                </div>
              )}
            </div>
          </>
        )}

        {(v === 'right-story' || v === 'right-story-pip') && (
          <>
            <div
              style={{
                flex: 1.15,
                background: '#1e293b',
                borderRadius: 3,
                position: 'relative',
              }}
            >
              {v === 'right-story-pip' && (
                <div
                  style={{
                    position: 'absolute',
                    left: 3,
                    bottom: 3,
                    width: 24,
                    height: 18,
                    background: '#475569',
                    border: '1px solid #fff',
                  }}
                />
              )}
            </div>
            <div
              style={{
                flex: 0.9,
                background: '#b91c1c',
                borderRadius: 3,
                padding: 4,
                fontSize: 6,
                lineHeight: 1.25,
                overflow: 'hidden',
              }}
            >
              {item.storyBody?.slice(0, 62)}
            </div>
          </>
        )}

        {v === 'pip-chroma' && (
          <div style={{ flex: 1, position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 3,
                bottom: 3,
                width: 26,
                height: 20,
                background: '#1e293b',
                border: '1px solid #fff',
                fontSize: 5.5,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              PiP
            </div>
          </div>
        )}
      </div>

      {/* Bottom Breaking Ticker Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: '#141416',
          fontSize: 6.5,
          fontWeight: 800,
        }}
      >
        <span style={{ background: '#dc2626', padding: '3px 5px', fontSize: 6 }}>BREAKING</span>
        <span
          style={{
            padding: '0 5px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {item.bottomHeadline}
        </span>
      </div>
    </div>
  );
};

export const ThemeDetailScreen: React.FC<Props> = ({
  themeId,
  title,
  favourites,
  onBack,
  onToggleFavourite,
  onSelectVariant,
}) => {
  const [ratioFilter, setRatioFilter] = useState<'ALL' | AspectRatio>('ALL');
  const items = THEME_VARIANTS.filter((v) => v.themeId === themeId);
  const baseList = items.length > 0 ? items : THEME_VARIANTS;
  const displayList =
    ratioFilter === 'ALL' ? baseList : baseList.filter((v) => v.aspectRatio === ratioFilter);

  return (
    <>
      <header className="nb-header">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Back">
          <ArrowLeft size={21} />
        </button>
        <div className="nb-header-title">{title}</div>
        <div style={{ width: 36 }} />
      </header>

      <div className="scroll-body">
        <div className="zone-strip" style={{ marginBottom: 10 }}>
          {(['ALL', '16:9', '9:16', '1:1', '4:5'] as const).map((r) => (
            <button
              key={r}
              type="button"
              className={`ui-pill ${ratioFilter === r ? 'active' : ''}`}
              style={{ flexShrink: 0 }}
              onClick={() => setRatioFilter(r)}
            >
              {r === 'ALL' ? `All (${baseList.length})` : r}
            </button>
          ))}
        </div>

        <div className="theme-detail-grid">
          {displayList.map((item) => {
            const isFav = favourites.includes(item.id);
            return (
              <div
                key={item.id}
                className="layout-tile"
                onClick={() => onSelectVariant(item)}
              >
                <button
                  type="button"
                  className="fav-heart-btn"
                  style={{ top: 9, right: 9, width: 24, height: 24 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavourite(item.id);
                  }}
                >
                  <Heart
                    size={13}
                    fill={isFav ? '#ef4444' : 'transparent'}
                    color={isFav ? '#ef4444' : '#ffffff'}
                  />
                </button>
                <LayoutMiniPreview item={item} />
                <div style={{ padding: '6px 4px 2px' }}>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{item.title}</div>
                  <div style={{ fontSize: 10.5, color: '#6e6367' }}>{item.subtitle}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
