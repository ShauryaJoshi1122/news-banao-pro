import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  Film,
  Gauge,
  Share2,
  Sparkles,
  Square,
  Video,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getSequenceTotalSeconds } from '../engine/canvasRenderer';
import { RESOLUTION_MAP } from '../templates/presets';
import { NewsProjectState } from '../types';

export interface StartRenderOptions {
  durationSec?: number;
  fps: 24 | 30 | 60;
  quality: 'compact' | 'standard' | 'high';
  scale: 'native' | 'fast-720p' | 'turbo-540p';
  includeAudio: boolean;
}

export interface RenderHistoryEntry {
  id: string;
  url: string;
  ext: string;
  sizeBytes: number;
  tookSec: number;
  resolution: string;
  createdAt: number;
}

interface Props {
  project: NewsProjectState;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  videoDuration: number;
  isExporting: boolean;
  isFinalizingExport: boolean;
  exportSeconds: number;
  exportTargetSeconds: number | null;
  exportedUrl: string | null;
  exportedExt: string;
  exportedSizeBytes: number;
  renderFps: number;
  avgFrameMs: number;
  lastRenderTookSec: number | null;
  renderHistory?: RenderHistoryEntry[];
  onBackToEditor: () => void;
  onStartExport: (opts: StartRenderOptions) => void;
  onStopExport: () => void;
  onTakeSnapshot: () => void;
  onShareExport: () => void;
}

export const RenderScreen: React.FC<Props> = ({
  project,
  canvasRef,
  videoDuration,
  isExporting,
  isFinalizingExport,
  exportSeconds,
  exportTargetSeconds,
  exportedUrl,
  exportedExt,
  exportedSizeBytes,
  renderFps,
  avgFrameMs,
  lastRenderTookSec,
  renderHistory = [],
  onBackToEditor,
  onStartExport,
  onStopExport,
  onTakeSnapshot,
  onShareExport,
}) => {
  const [presetKey, setPresetKey] = useState<'turbo' | 'hd' | 'studio'>('hd');
  const [scale, setScale] = useState<'native' | 'fast-720p' | 'turbo-540p'>('fast-720p');
  const [fps, setFps] = useState<24 | 30 | 60>(24);
  const [quality, setQuality] = useState<'compact' | 'standard' | 'high'>('compact');
  const [includeAudio, setIncludeAudio] = useState(true);

  const seqTotalSec = useMemo(() => Math.ceil(getSequenceTotalSeconds(project)), [project]);
  const hasStoryLength = Boolean(project.sequenceEnabled || project.introOutro?.outroEnabled);
  const hasClipLength = project.mainMedia.type === 'video' && videoDuration > 1;

  const [selectedDuration, setSelectedDuration] = useState<number | null>(() =>
    hasStoryLength ? seqTotalSec : hasClipLength ? Math.ceil(videoDuration) : 10
  );

  const baseDims = RESOLUTION_MAP[project.resolution] ?? { width: 1280, height: 720, label: 'HD' };
  const targetDims = useMemo(() => {
    if (scale === 'native') return { w: baseDims.width, h: baseDims.height };
    const targetShort = scale === 'turbo-540p' ? 540 : 720;
    const curShort = Math.min(baseDims.width, baseDims.height);
    if (curShort <= targetShort) return { w: baseDims.width, h: baseDims.height };
    const r = targetShort / curShort;
    return {
      w: Math.round((baseDims.width * r) / 2) * 2,
      h: Math.round((baseDims.height * r) / 2) * 2,
    };
  }, [baseDims.height, baseDims.width, scale]);

  const applyPreset = (kind: 'turbo' | 'hd' | 'studio') => {
    setPresetKey(kind);
    if (kind === 'turbo') {
      setScale('turbo-540p');
      setFps(24);
      setQuality('compact');
    } else if (kind === 'hd') {
      setScale('fast-720p');
      setFps(30);
      setQuality('standard');
    } else {
      setScale('native');
      setFps(30);
      setQuality('high');
    }
  };

  const frameBudgetMs = Math.round(1000 / fps);
  const isOverBudget = avgFrameMs > frameBudgetMs * 0.85;
  const estMbPerMin = quality === 'high' ? 56 : quality === 'standard' ? 34 : 19;
  const estFileMb = selectedDuration
    ? Math.max(0.4, (selectedDuration / 60) * estMbPerMin).toFixed(1)
    : null;

  const progressPct =
    exportTargetSeconds && exportTargetSeconds > 0
      ? Math.min(100, Math.round((exportSeconds / exportTargetSeconds) * 100))
      : 0;

  return (
    <>
      <header className="nb-header">
        <button type="button" className="icon-btn" onClick={onBackToEditor} aria-label="Back to Editor">
          <ArrowLeft size={21} />
        </button>
        <div className="nb-header-title">
          <Film size={18} color="#881d38" />
          <span>Render & Export Studio</span>
        </div>
        <button type="button" className="ui-btn" style={{ minHeight: 32, padding: '5px 10px', fontSize: 12 }} onClick={onTakeSnapshot}>
          <Camera size={14} /> PNG
        </button>
      </header>

      <div className="editor-workspace">
        {/* Live Render Monitor Stage */}
        <section className="editor-preview-wrap">
          <div className="canvas-box">
            <canvas
              ref={canvasRef}
              className="editor-canvas"
              style={{ maxHeight: '34dvh' }}
            />
            <div
              style={{
                position: 'absolute',
                left: 10,
                top: 10,
                background: isExporting ? 'rgba(220, 38, 38, 0.9)' : 'rgba(17, 13, 15, 0.78)',
                color: '#fff',
                borderRadius: 999,
                padding: '3px 9px',
                fontSize: 10.5,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background: isExporting ? '#fff' : '#22c55e',
                }}
              />
              {isExporting ? 'RENDERING LIVE' : 'RENDER MONITOR'}
            </div>
            <div
              style={{
                position: 'absolute',
                right: 10,
                top: 10,
                background: 'rgba(17, 13, 15, 0.78)',
                color: '#f8fafc',
                borderRadius: 999,
                padding: '3px 9px',
                fontSize: 10.5,
                fontWeight: 700,
              }}
            >
              {targetDims.w}×{targetDims.h}
            </div>
          </div>

          {/* Live Speed & Frame Telemetry Strip */}
          <div className="transport-strip">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span
                className="ui-pill"
                style={{
                  minHeight: 0,
                  padding: '3px 9px',
                  fontSize: 11,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Gauge size={12} /> {renderFps || fps} FPS
              </span>
              <span
                className="ui-pill"
                style={{
                  minHeight: 0,
                  padding: '3px 9px',
                  fontSize: 11,
                  background: !isOverBudget ? '#dcfce7' : '#ffedd5',
                  color: !isOverBudget ? '#166534' : '#9a3412',
                  borderColor: 'transparent',
                }}
              >
                {avgFrameMs > 0
                  ? `${avgFrameMs.toFixed(1)} ms/frame • ${isOverBudget ? 'Try 540p' : 'Smooth'}`
                  : 'Engine Ready'}
              </span>
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#675c61' }}>
              {project.channel.name} • {project.aspectRatio}
            </span>
          </div>
        </section>

        {/* Render Controls & Output */}
        <section className="editor-controls">
          {isFinalizingExport ? (
            <div className="ui-card" style={{ borderColor: '#881d38', textAlign: 'center', padding: 24 }}>
              <Sparkles size={28} color="#881d38" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 800, fontSize: 16, color: '#881d38', marginBottom: 4 }}>
                Finalizing Video File…
              </div>
              <p style={{ fontSize: 12.5, color: '#675c61', margin: 0 }}>
                Packing final video frames & mixed audio track cleanly.
              </p>
            </div>
          ) : isExporting ? (
            <div className="ui-card" style={{ borderColor: '#dc2626' }}>
              <div className="ui-card-title">
                <span style={{ color: '#dc2626', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Zap size={16} /> Rendering In Progress
                </span>
                <span style={{ fontSize: 13, fontWeight: 900 }}>
                  {exportTargetSeconds ? `${progressPct}%` : `${exportSeconds}s`}
                </span>
              </div>

              <div
                style={{
                  height: 10,
                  borderRadius: 999,
                  background: '#f3e8ec',
                  overflow: 'hidden',
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: exportTargetSeconds ? `${progressPct}%` : '60%',
                    background: 'linear-gradient(90deg, #881d38, #dc2626)',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  color: '#675c61',
                  marginBottom: 12,
                }}
              >
                <span>
                  Elapsed: <strong>{exportSeconds}s</strong>
                  {exportTargetSeconds ? ` / ${exportTargetSeconds}s (ETA ${Math.max(0, exportTargetSeconds - exportSeconds)}s)` : ''}
                </span>
                <span>
                  {targetDims.w}×{targetDims.h} • {fps} FPS
                </span>
              </div>

              <button type="button" className="ui-btn primary" style={{ width: '100%' }} onClick={onStopExport}>
                <Square size={14} /> Stop & Save Video Now
              </button>
            </div>
          ) : (
            <>
              {/* Speed & Quality Presets */}
              <div className="ui-card">
                <div className="ui-card-title">
                  <span>1. Choose Render Speed Preset</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {(
                    [
                      {
                        id: 'turbo',
                        title: 'Ultra-Fast Turbo (540p • 24 FPS)',
                        desc: '4× fewer pixels • Small file for WhatsApp & quick sharing',
                      },
                      {
                        id: 'hd',
                        title: 'Fast HD 720p (Recommended)',
                        desc: 'Balanced render speed • Crisp HD for YouTube & Reels',
                      },
                      {
                        id: 'studio',
                        title: `Studio Original (${baseDims.width}×${baseDims.height})`,
                        desc: 'Maximum sharpness & 7.5 Mbps broadcast bitrate',
                      },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="ui-card"
                      style={{
                        marginBottom: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        padding: '10px 12px',
                        borderColor: presetKey === p.id ? '#881d38' : undefined,
                        background: presetKey === p.id ? '#faedf0' : '#fff',
                      }}
                      onClick={() => applyPreset(p.id)}
                    >
                      <div style={{ fontWeight: 800, fontSize: 13, color: presetKey === p.id ? '#881d38' : 'var(--text)' }}>
                        {p.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#675c61', marginTop: 2 }}>{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Duration + Audio */}
              <div className="ui-card">
                <div className="ui-card-title">
                  <span>2. Duration & Output Settings</span>
                  <button
                    type="button"
                    className={`ui-pill ${includeAudio ? 'active' : ''}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 0, padding: '3px 9px' }}
                    onClick={() => setIncludeAudio((v) => !v)}
                  >
                    {includeAudio ? <Volume2 size={12} /> : <VolumeX size={12} />}
                    {includeAudio ? 'Audio ON' : 'Muted (Faster)'}
                  </button>
                </div>

                <div className="ui-field">
                  <label>Video Duration</label>
                  <div className="ui-pill-row">
                    {hasStoryLength && (
                      <button
                        type="button"
                        className={`ui-pill ${selectedDuration === seqTotalSec ? 'active' : ''}`}
                        onClick={() => setSelectedDuration(seqTotalSec)}
                      >
                        Full Story ({seqTotalSec}s)
                      </button>
                    )}
                    {hasClipLength && (
                      <button
                        type="button"
                        className={`ui-pill ${selectedDuration === Math.ceil(videoDuration) ? 'active' : ''}`}
                        onClick={() => setSelectedDuration(Math.ceil(videoDuration))}
                      >
                        Match Clip ({Math.ceil(videoDuration)}s)
                      </button>
                    )}
                    {[5, 10, 15, 30, 60].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        className={`ui-pill ${selectedDuration === sec ? 'active' : ''}`}
                        onClick={() => setSelectedDuration(sec)}
                      >
                        {sec}s
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`ui-pill ${selectedDuration === null ? 'active' : ''}`}
                      onClick={() => setSelectedDuration(null)}
                    >
                      Manual Stop
                    </button>
                  </div>
                </div>

                <div className="ui-grid-2" style={{ marginBottom: 10 }}>
                  <div className="ui-field" style={{ marginBottom: 0 }}>
                    <label>Frame Rate</label>
                    <select
                      value={fps}
                      onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                    >
                      <option value={24}>24 FPS (Fastest)</option>
                      <option value={30}>30 FPS (Smooth)</option>
                      <option value={60}>60 FPS (Ultra)</option>
                    </select>
                  </div>
                  <div className="ui-field" style={{ marginBottom: 0 }}>
                    <label>Resolution Scale</label>
                    <select
                      value={scale}
                      onChange={(e) =>
                        setScale(e.target.value as 'native' | 'fast-720p' | 'turbo-540p')
                      }
                    >
                      <option value="turbo-540p">Turbo 540p</option>
                      <option value="fast-720p">Fast HD 720p</option>
                      <option value="native">Original ({baseDims.width}×{baseDims.height})</option>
                    </select>
                  </div>
                </div>

                <div className="ui-field" style={{ marginBottom: 10 }}>
                  <label>Bitrate Quality {estFileMb ? `• Est. ~${estFileMb} MB` : ''}</label>
                  <div className="ui-pill-row">
                    {(
                      [
                        { id: 'compact', label: 'Compact (2.5 Mbps)' },
                        { id: 'standard', label: 'Balanced (4.5 Mbps)' },
                        { id: 'high', label: 'Broadcast (7.5 Mbps)' },
                      ] as const
                    ).map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        className={`ui-pill ${quality === q.id ? 'active' : ''}`}
                        onClick={() => setQuality(q.id)}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="sidebar-create-btn"
                  onClick={() =>
                    onStartExport({
                      durationSec: selectedDuration ?? undefined,
                      fps,
                      quality,
                      scale,
                      includeAudio,
                    })
                  }
                >
                  <Video size={17} />
                  {selectedDuration
                    ? `Render ${selectedDuration}s Video (${targetDims.w}×${targetDims.h})`
                    : `Start Live Render (${targetDims.w}×${targetDims.h})`}
                </button>
              </div>
            </>
          )}

          {/* Exported Output Preview */}
          {exportedUrl && !isExporting && !isFinalizingExport && (
            <div className="ui-card" style={{ borderColor: '#86efac', background: '#f7fee7' }}>
              <div className="ui-card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#166534' }}>
                  <CheckCircle2 size={17} /> Render Complete
                </span>
                <span className="ui-pill" style={{ background: '#dcfce7', color: '#166534', borderColor: '#bbf7d0' }}>
                  {exportedExt.toUpperCase()} • {(exportedSizeBytes / (1024 * 1024)).toFixed(1)} MB
                  {lastRenderTookSec ? ` • ${lastRenderTookSec}s` : ''}
                </span>
              </div>

              <video
                controls
                src={exportedUrl}
                style={{ width: '100%', maxHeight: 240, borderRadius: 10, background: '#000', marginBottom: 10 }}
              />

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  href={exportedUrl}
                  download={`samachar-banao-${Date.now()}.${exportedExt}`}
                  className="ui-btn primary"
                  style={{ flex: 1, textDecoration: 'none' }}
                >
                  <Download size={15} /> Download Video (.{exportedExt})
                </a>
                <button type="button" className="ui-btn" onClick={onShareExport}>
                  <Share2 size={15} /> Share
                </button>
              </div>
            </div>
          )}

          {/* Session Render History */}
          {renderHistory.length > 0 && !isExporting && (
            <div className="ui-card">
              <div className="ui-card-title">
                <span>Recent Renders ({renderHistory.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {renderHistory.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: idx === 0 ? '#faf2f4' : '#f8f5f6',
                      border: '1px solid #eadfe3',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 800 }}>
                        {item.resolution} • {item.ext.toUpperCase()} ({(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB)
                      </div>
                      <div style={{ fontSize: 11, color: '#675c61' }}>
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Took {item.tookSec}s
                      </div>
                    </div>
                    <a
                      href={item.url}
                      download={`samachar-banao-${item.id}.${item.ext}`}
                      className="ui-btn"
                      style={{ minHeight: 32, padding: '5px 10px', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      <Download size={13} /> Save
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
};
