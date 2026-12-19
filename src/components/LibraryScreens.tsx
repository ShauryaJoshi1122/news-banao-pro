import React, { useState } from 'react';
import { Copy, FolderOpen, Frame, Heart, Lock, Menu, Plus, Search, Trash2 } from 'lucide-react';
import { CustomFrameItem, NewsProjectState, ThemeVariantItem } from '../types';
import { LayoutMiniPreview } from './ThemeDetailScreen';

export const ProjectsScreen: React.FC<{
  projects: NewsProjectState[];
  onOpenProject: (p: NewsProjectState) => void;
  onDuplicateProject: (p: NewsProjectState) => void;
  onDeleteProject: (id: string) => void;
  onCreateNew: () => void;
  onOpenDrawer: () => void;
}> = ({ projects, onOpenProject, onDuplicateProject, onDeleteProject, onCreateNew, onOpenDrawer }) => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? projects.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.headline.title.toLowerCase().includes(q) ||
          p.channel.name.toLowerCase().includes(q)
      )
    : projects;

  return (
  <>
    <header className="nb-header">
      <button type="button" className="icon-btn mobile-menu-btn" onClick={onOpenDrawer}>
        <Menu size={22} />
      </button>
      <div className="nb-header-title">Projects ({projects.length})</div>
      <button type="button" className="icon-btn" onClick={onCreateNew} title="New Bulletin">
        <Plus size={20} />
      </button>
    </header>

    <div className="scroll-body">
      <div className="scroll-inner">
      {projects.length > 0 && (
        <div className="search-bar-pro" style={{ marginBottom: 12 }}>
          <Search size={15} color="#8f8488" />
          <input
            type="text"
            placeholder="Search saved projects or headlines..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 13,
              color: 'var(--text)',
            }}
          />
        </div>
      )}
      {filtered.length === 0 ? (
        <div className="ui-card" style={{ textAlign: 'center', padding: 28 }}>
          <FolderOpen size={32} color="#7e2d40" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {projects.length === 0 ? 'No Saved Projects Yet' : 'No Matching Projects'}
          </div>
          <p style={{ fontSize: 12.5, color: '#6e6367', margin: '0 0 14px' }}>
            {projects.length === 0
              ? 'Create a news video or save a draft from the studio editor to access it here anytime.'
              : 'Try a different keyword or clear your search filter.'}
          </p>
          <button type="button" className="maroon-pill-btn" onClick={onCreateNew}>
            <Plus size={14} /> Create New Bulletin
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="ui-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 11,
                marginBottom: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  flex: 1,
                  minWidth: 0,
                  cursor: 'pointer',
                }}
                onClick={() => onOpenProject(p)}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 10,
                    background: `linear-gradient(145deg, ${p.headline.badgeBg || '#881d38'}, #181416)`,
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 10.5,
                    fontWeight: 900,
                    flexShrink: 0,
                    border: '1px solid rgba(0,0,0,0.1)',
                  }}
                >
                  {p.aspectRatio}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 14,
                      marginBottom: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {p.channel.name} • {p.name}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#6e6367',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      marginBottom: 4,
                    }}
                  >
                    {p.headline.title}
                  </div>
                  <span className="ui-pill" style={{ padding: '2px 8px', minHeight: 0, fontSize: 10 }}>
                    {p.resolution}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                <button
                  type="button"
                  className="ui-btn"
                  title="Duplicate project"
                  onClick={() => onDuplicateProject(p)}
                  style={{ minHeight: 34, padding: '6px 9px' }}
                >
                  <Copy size={14} />
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  title="Delete project"
                  onClick={() => onDeleteProject(p.id)}
                  style={{ minHeight: 34, padding: '6px 9px' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  </>
  );
};

export const FavouritesScreen: React.FC<{
  variants: ThemeVariantItem[];
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onSelectVariant: (v: ThemeVariantItem) => void;
  onOpenDrawer: () => void;
}> = ({ variants, favourites, onToggleFavourite, onSelectVariant, onOpenDrawer }) => {
  const favItems = variants.filter((v) => favourites.includes(v.id));
  return (
    <>
      <header className="nb-header">
        <button type="button" className="icon-btn mobile-menu-btn" onClick={onOpenDrawer}>
          <Menu size={22} />
        </button>
        <div className="nb-header-title">Favourites</div>
        <div style={{ width: 36 }} />
      </header>

      <div className="scroll-body">
        <div className="scroll-inner">
        {favItems.length === 0 ? (
          <div className="ui-card" style={{ textAlign: 'center', padding: 28 }}>
            <Heart size={32} color="#7e2d40" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700, marginBottom: 4 }}>No Favourites Yet</div>
            <p style={{ fontSize: 12.5, color: '#6e6367', margin: 0 }}>
              Tap the heart icon on any template in Home or Themes to pin your favourite news layouts.
            </p>
          </div>
        ) : (
          <div className="theme-detail-grid">
            {favItems.map((item) => (
              <div key={item.id} className="layout-tile" onClick={() => onSelectVariant(item)}>
                <button
                  type="button"
                  className="fav-heart-btn"
                  style={{ top: 9, right: 9, width: 24, height: 24 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavourite(item.id);
                  }}
                >
                  <Heart size={13} fill="#ef4444" color="#ef4444" />
                </button>
                <LayoutMiniPreview item={item} />
                <div style={{ padding: '6px 4px 2px', fontSize: 12, fontWeight: 700 }}>
                  {item.title}
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </>
  );
};

export const MyFramesScreen: React.FC<{
  frames: CustomFrameItem[];
  adminFrameVariants?: ThemeVariantItem[];
  isAdmin?: boolean;
  onUploadFrame: (file: File) => void;
  onUseFrame: (frame: CustomFrameItem) => void;
  onUseAdminVariant?: (v: ThemeVariantItem) => void;
  onDeleteFrame: (id: string) => void;
  onOpenDrawer: () => void;
}> = ({
  frames,
  adminFrameVariants = [],
  isAdmin = false,
  onUploadFrame,
  onUseFrame,
  onUseAdminVariant,
  onDeleteFrame,
  onOpenDrawer,
}) => (
  <>
    <header className="nb-header">
      <button type="button" className="icon-btn mobile-menu-btn" onClick={onOpenDrawer}>
        <Menu size={22} />
      </button>
      <div className="nb-header-title">{isAdmin ? 'Admin Frames' : 'Studio Frames'}</div>
      {isAdmin ? (
        <label className="icon-btn" style={{ cursor: 'pointer' }}>
          <Plus size={20} />
          <input
            type="file"
            accept="image/png,image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadFrame(f);
            }}
          />
        </label>
      ) : (
        <div style={{ width: 36 }} />
      )}
    </header>

    <div className="scroll-body">
      <div className="scroll-inner">
      {isAdmin ? (
        <div className="ui-card" style={{ borderStyle: 'dashed', borderWidth: 1.5, borderColor: '#cfaeb8' }}>
          <div className="ui-card-title">
            <span>Custom Frame Templates (Admin Only)</span>
            <label className="maroon-pill-btn" style={{ cursor: 'pointer' }}>
              <Plus size={13} /> Add Frame
              <input
                type="file"
                accept="image/png,image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadFrame(f);
                }}
              />
            </label>
          </div>
          <p style={{ fontSize: 12, color: '#6e6367', margin: 0 }}>
            Upload transparent PNG or green-screen news frames to auto-detect video & text slots.
          </p>
        </div>
      ) : (
        <div className="ui-card" style={{ background: '#f5f3ff', borderColor: '#ddd6fe' }}>
          <div className="ui-card-title" style={{ marginBottom: 4 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5b21b6' }}>
              <Lock size={14} /> Official Admin-Published Frames
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#4f4448', margin: 0 }}>
            Only administrators can add new templates & custom frames. New layouts published by Admin sync here automatically every hour.
          </p>
        </div>
      )}

      {adminFrameVariants.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 8 }}>Admin Custom Frame Templates ({adminFrameVariants.length})</div>
          <div className="theme-detail-grid">
            {adminFrameVariants.map((v) => (
              <button
                key={v.id}
                type="button"
                className="layout-tile"
                onClick={() => onUseAdminVariant?.(v)}
              >
                <img
                  src={v.frameOverlayUrl || ''}
                  alt={v.title}
                  style={{ width: '100%', aspectRatio: '16/9', objectFit: 'contain', background: '#1c1d22', borderRadius: 6 }}
                />
                <div style={{ fontSize: 11.5, fontWeight: 700, padding: '6px 4px 2px' }}>{v.title}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {isAdmin && (frames.length === 0 ? (
        <div className="ui-card" style={{ textAlign: 'center', padding: 26 }}>
          <Frame size={30} color="#7e2d40" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 700, fontSize: 13.5 }}>No Local Custom Frames Yet</div>
        </div>
      ) : (
        <div className="theme-detail-grid">
          {frames.map((fr) => (
            <div key={fr.id} className="layout-tile">
              <img
                src={fr.url}
                alt={fr.name}
                style={{
                  width: '100%',
                  aspectRatio: '16/9',
                  objectFit: 'contain',
                  background: '#1c1d22',
                  borderRadius: 6,
                }}
                onClick={() => onUseFrame(fr)}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 4px 2px',
                }}
              >
                <span
                  style={{ fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                  onClick={() => onUseFrame(fr)}
                >
                  {fr.name}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 26, height: 26 }}
                  onClick={() => onDeleteFrame(fr.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ))}
      {!isAdmin && adminFrameVariants.length === 0 && (
        <div className="ui-card" style={{ textAlign: 'center', padding: 26 }}>
          <Frame size={30} color="#6d28d9" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>All Official Templates Ready on Home</div>
          <p style={{ fontSize: 12, color: '#6e6367', margin: 0 }}>
            Pick any template from the Home tab to edit video, audio, and headlines.
          </p>
        </div>
      )}
      </div>
    </div>
  </>
);
