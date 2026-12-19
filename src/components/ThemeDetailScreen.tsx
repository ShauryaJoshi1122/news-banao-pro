import React, { useState } from 'react';
import { ArrowLeft, Heart } from 'lucide-react';
import { STOCK_SCENES } from '../templates/stockScenes';
import { AspectRatio, ThemeVariantItem } from '../types';

interface Props {
  themeId: string;
  title: string;
  variants: ThemeVariantItem[];
  favourites: string[];
  onBack: () => void;
  onToggleFavourite: (id: string) => void;
  onSelectVariant: (variant: ThemeVariantItem) => void;
}

export const LayoutMiniPreview: React.FC<{ item: ThemeVariantItem; cardHeight?: number }> = ({
  item,
  cardHeight,
}) => {
  const v = item.layoutVariant;
  const mainImg = item.sceneKey ? STOCK_SCENES[item.sceneKey] : null;
  const pipImg = item.pipSceneKey ? STOCK_SCENES[item.pipSceneKey] : null;

  const frameBorder =
    item.frameStyle === 'gold-festive'
      ? '3px solid #facc15'
      : item.frameStyle === 'news-red'
        ? '3px solid #991b1b'
        : item.frameStyle === 'prime-gold'
          ? '3px solid #f59e0b'
          : item.frameStyle === 'express-yellow'
            ? '3px solid #facc15'
            : item.frameStyle === 'tricolor-republic'
              ? '3px solid #f97316'
              : 'none';

  const cz = item.customZones;

  if (cz && item.frameOverlayUrl) {
    return (
      <div
        className="layout-tile-screen"
        style={{
          background: item.previewBg,
          border: frameBorder,
          aspectRatio: cardHeight ? undefined : item.aspectRatio === '9:16' ? '10 / 13' : '16 / 10',
          height: cardHeight,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {cz.mainMedia && (
          <div
            style={{
              position: 'absolute',
              left: `${cz.mainMedia.x}%`,
              top: `${cz.mainMedia.y}%`,
              width: `${cz.mainMedia.w}%`,
              height: `${cz.mainMedia.h}%`,
              background: '#0f172a',
              overflow: 'hidden',
              zIndex: 1,
            }}
          >
            {mainImg && (
              <img
                src={mainImg}
                alt=""
                loading="lazy"
                decoding="async"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
          </div>
        )}
        {cz.pipMedia && (
          <div
            style={{
              position: 'absolute',
              left: `${cz.pipMedia.x}%`,
              top: `${cz.pipMedia.y}%`,
              width: `${cz.pipMedia.w}%`,
              height: `${cz.pipMedia.h}%`,
              background: '#1e293b',
              overflow: 'hidden',
              zIndex: 1,
            }}
          >
            {(pipImg || mainImg) && (
              <img
                src={pipImg ?? mainImg!}
                alt=""
                loading="lazy"
                decoding="async"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
          </div>
        )}
        <img
          src={item.frameOverlayUrl}
          alt=""
          loading="lazy"
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            pointerEvents: 'none',
            zIndex: 2,
          }}
        />
        {cz.storyPanel && (
          <div
            style={{
              position: 'absolute',
              left: `${cz.storyPanel.x}%`,
              top: `${cz.storyPanel.y}%`,
              width: `${cz.storyPanel.w}%`,
              height: `${cz.storyPanel.h}%`,
              background: `linear-gradient(135deg, ${item.accentColor}, #7f1d1d)`,
              color: '#ffffff',
              padding: 3,
              fontSize: 4.8,
              lineHeight: 1.25,
              overflow: 'hidden',
              zIndex: 3,
            }}
          >
            {(item.storyBody || 'Breaking story report...').slice(0, 110)}
          </div>
        )}
        {cz.topBar && (
          <div
            style={{
              position: 'absolute',
              left: `${cz.topBar.x}%`,
              top: `${cz.topBar.y}%`,
              width: `${cz.topBar.w}%`,
              height: `${cz.topBar.h}%`,
              display: 'flex',
              alignItems: 'center',
              padding: '0 4px',
              color: '#ffffff',
              fontSize: 5.5,
              fontWeight: 900,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              zIndex: 3,
            }}
          >
            {item.topHeadline}
          </div>
        )}
        {cz.lowerHeadline && (
          <div
            style={{
              position: 'absolute',
              left: `${cz.lowerHeadline.x}%`,
              top: `${cz.lowerHeadline.y}%`,
              width: `${cz.lowerHeadline.w}%`,
              height: `${cz.lowerHeadline.h}%`,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              padding: '0 4px',
              color: item.accentColor === '#ca8a04' ? '#111827' : '#ffffff',
              fontSize: 5.5,
              fontWeight: 800,
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              zIndex: 3,
            }}
          >
            <span style={{ background: item.accentColor, color: '#fff', padding: '1px 3px', fontSize: 4.8, borderRadius: 2 }}>
              {item.badgeLabel ?? 'BREAKING'}
            </span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.bottomHeadline}</span>
          </div>
        )}
        {(cz.customStickers ?? []).map((st) => (
          <img
            key={st.id}
            src={st.imageUrl}
            alt=""
            style={{
              position: 'absolute',
              left: `${st.box.x}%`,
              top: `${st.box.y}%`,
              width: `${st.box.w}%`,
              height: `${st.box.h}%`,
              objectFit: 'contain',
              pointerEvents: 'none',
              zIndex: 4,
            }}
          />
        ))}
        {(cz.customTexts ?? []).map((ct) => (
          <div
            key={ct.id}
            style={{
              position: 'absolute',
              left: `${ct.box.x}%`,
              top: `${ct.box.y}%`,
              width: `${ct.box.w}%`,
              height: `${ct.box.h}%`,
              background: ct.bgColor === 'transparent' ? 'transparent' : ct.bgColor,
              color: ct.color,
              fontSize: 5.2,
              fontWeight: ct.bold === false ? 600 : 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: ct.align === 'left' ? 'flex-start' : ct.align === 'right' ? 'flex-end' : 'center',
              borderRadius: 2,
              padding: '0 2px',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            {ct.text}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="layout-tile-screen"
      style={{
        background: item.previewBg,
        border: frameBorder,
        aspectRatio: cardHeight ? undefined : item.aspectRatio === '9:16' ? '10 / 13' : '16 / 10',
        height: cardHeight,
        position: 'relative',
      }}
    >
      {item.frameOverlayUrl && (
        <img
          src={item.frameOverlayUrl}
          alt=""
          loading="lazy"
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.92,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}
      {(item.customZones?.customStickers ?? []).map((st) => (
        <img
          key={st.id}
          src={st.imageUrl}
          alt=""
          style={{
            position: 'absolute',
            left: `${st.box.x}%`,
            top: `${st.box.y}%`,
            width: `${st.box.w}%`,
            height: `${st.box.h}%`,
            objectFit: 'contain',
            pointerEvents: 'none',
            zIndex: 3,
          }}
        />
      ))}
      {(item.customZones?.customTexts ?? []).map((ct) => (
        <div
          key={ct.id}
          style={{
            position: 'absolute',
            left: `${ct.box.x}%`,
            top: `${ct.box.y}%`,
            width: `${ct.box.w}%`,
            height: `${ct.box.h}%`,
            background: ct.bgColor === 'transparent' ? 'transparent' : ct.bgColor,
            color: ct.color,
            fontSize: 5.5,
            fontWeight: ct.bold === false ? 600 : 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: ct.align === 'left' ? 'flex-start' : ct.align === 'right' ? 'flex-end' : 'center',
            borderRadius: 2,
            padding: '0 2px',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            zIndex: 4,
          }}
        >
          {ct.text}
        </div>
      ))}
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
          zIndex: 2,
        }}
      >
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {item.topHeadline.slice(0, 34)}
        </span>
        <span
          style={{
            background: '#090d16',
            padding: '1px 4px',
            borderRadius: 3,
            fontSize: 5.5,
            marginLeft: 4,
            flexShrink: 0,
          }}
        >
          LOGO
        </span>
      </div>

      {/* Middle body with real visual scene */}
      <div style={{ flex: 1, padding: 3, display: 'flex', gap: 3, minHeight: 0, position: 'relative' }}>
        {v === 'story-full' && (
          <div
            style={{
              flex: 1,
              background: `linear-gradient(135deg, ${item.accentColor}, #7f1d1d)`,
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
                borderRadius: 3,
                overflow: 'hidden',
                position: 'relative',
                background: '#1e293b',
              }}
            >
              {(pipImg || mainImg) && (
                <img
                  src={pipImg ?? mainImg!}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              )}
              {v !== 'split-50' && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: item.accentColor,
                    fontSize: 5.8,
                    fontWeight: 800,
                    padding: '1px 3px',
                    textAlign: 'center',
                  }}
                >
                  {v === 'dual-box' ? item.leftCaption || 'TYPE TEXT' : item.leftCaption || 'REPORTER'}
                </div>
              )}
            </div>
            <div
              style={{
                flex: 1,
                borderRadius: 3,
                overflow: 'hidden',
                position: 'relative',
                background: '#0f172a',
              }}
            >
              {mainImg && (
                <img
                  src={mainImg}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              )}
              {v === 'dual-box' && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: item.accentColor,
                    fontSize: 5.8,
                    fontWeight: 800,
                    padding: '1px 3px',
                    textAlign: 'center',
                  }}
                >
                  {item.rightCaption || 'TYPE TEXT'}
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
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              {mainImg && (
                <img
                  src={mainImg}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              )}
              {v === 'right-story-pip' && pipImg && (
                <img
                  src={pipImg}
                  alt=""
                  style={{
                    position: 'absolute',
                    left: 3,
                    bottom: 3,
                    width: 26,
                    height: 18,
                    objectFit: 'cover',
                    border: '1.5px solid #fff',
                    borderRadius: 2,
                  }}
                />
              )}
            </div>
            <div
              style={{
                flex: 0.9,
                background: `linear-gradient(135deg, ${item.accentColor}, #7f1d1d)`,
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

        {(v === 'standard' || v === 'pip-chroma') && (
          <div
            style={{
              flex: 1,
              position: 'relative',
              borderRadius: 3,
              overflow: 'hidden',
              background: '#0f172a',
            }}
          >
            {mainImg && (
              <img
                src={mainImg}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
            {item.infoWidget?.enabled && (
              <div
                style={{
                  position: 'absolute',
                  top: 3,
                  left: 3,
                  background: 'rgba(15,23,42,0.88)',
                  color: '#facc15',
                  fontSize: 5.5,
                  fontWeight: 800,
                  padding: '1px 4px',
                  borderRadius: 3,
                }}
              >
                {item.infoWidget.label} {item.infoWidget.value}
              </div>
            )}
            {item.lBand?.enabled && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: item.lBand.side === 'left' ? 0 : undefined,
                  right: item.lBand.side === 'right' ? 0 : undefined,
                  width: '28%',
                  background: 'rgba(17,24,39,0.92)',
                  padding: 3,
                  fontSize: 5,
                  lineHeight: 1.3,
                }}
              >
                <div style={{ background: item.accentColor, padding: '1px 2px', fontWeight: 800 }}>
                  {item.lBand.title}
                </div>
                {item.lBand.items.slice(0, 2).map((pt) => (
                  <div key={pt} style={{ marginTop: 2, opacity: 0.9 }}>
                    • {pt}
                  </div>
                ))}
              </div>
            )}
            {v === 'pip-chroma' && (
              <div
                style={{
                  position: 'absolute',
                  left: 3,
                  bottom: 3,
                  width: 28,
                  height: 20,
                  border: '1.5px solid #fff',
                  borderRadius: 3,
                  overflow: 'hidden',
                  background: '#1e293b',
                }}
              >
                {pipImg && (
                  <img
                    src={pipImg}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Breaking Ticker Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          background: item.bannerBg,
          color: item.bannerTextColor ?? '#ffffff',
          fontSize: 6.5,
          fontWeight: 800,
        }}
      >
        <span style={{ background: item.accentColor, color: '#fff', padding: '3px 5px', fontSize: 5.5 }}>
          {item.badgeLabel ?? 'BREAKING'}
        </span>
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
  variants,
  favourites,
  onBack,
  onToggleFavourite,
  onSelectVariant,
}) => {
  const [ratioFilter, setRatioFilter] = useState<'ALL' | AspectRatio>('ALL');
  const catMatched = variants.filter((v) => v.category.toLowerCase() === title.toLowerCase());
  const themeMatched = variants.filter((v) => v.themeId === themeId);
  const baseList = catMatched.length > 0 ? catMatched : themeMatched;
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
        <div className="scroll-inner">
          <div className="zone-strip" style={{ marginBottom: 12 }}>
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

        {displayList.length === 0 ? (
          <div className="ui-card" style={{ textAlign: 'center', padding: 24 }}>
            <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 4 }}>No Live Templates Here Yet</div>
            <p style={{ fontSize: 12, color: '#6e6367', margin: 0 }}>
              Templates published by Admin for this category or format will show up here automatically.
            </p>
          </div>
        ) : (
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
        )}
        </div>
      </div>
    </>
  );
};
