import React, { useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, Sparkles, X } from 'lucide-react';
import { detectTemplateZonesFromImage } from '../engine/zoneDetector';
import { CustomZoneLayout, PercentBox } from '../types';

type ZoneKey = 'mainMedia' | 'pipMedia' | 'topBar' | 'lowerHeadline' | 'ticker';

const ZONE_META: Record<ZoneKey, { label: string; color: string; bg: string }> = {
  mainMedia: { label: 'Main Video', color: '#16a34a', bg: 'rgba(22, 163, 74, 0.24)' },
  pipMedia: { label: '2nd / PiP', color: '#eab308', bg: 'rgba(234, 179, 8, 0.24)' },
  topBar: { label: 'Top Text', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.26)' },
  lowerHeadline: { label: 'Headline', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.26)' },
  ticker: { label: 'Ticker', color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.26)' },
};

const METHOD_LABELS: Record<CustomZoneLayout['detectionMethod'], string> = {
  'auto-alpha': 'Transparent Window Auto-Detected',
  'auto-green': 'Green-Screen Slot Auto-Detected (Auto Cutout ON)',
  'auto-dark': 'Dark Video Slot Auto-Detected',
  'auto-fallback': 'Smart Fallback Broadcast Layout',
  manual: 'Custom Manual Layout',
};

interface Props {
  title: string;
  frameUrl: string;
  initialZones: CustomZoneLayout;
  onConfirm: (zones: CustomZoneLayout) => void;
  onCancel: () => void;
}

export const ZoneCheckModal: React.FC<Props> = ({
  title,
  frameUrl,
  initialZones,
  onConfirm,
  onCancel,
}) => {
  const [zones, setZones] = useState<CustomZoneLayout>(initialZones);
  const [activeKey, setActiveKey] = useState<ZoneKey>('mainMedia');
  const [reDetecting, setReDetecting] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    key: ZoneKey;
    startClientX: number;
    startClientY: number;
    origBox: PercentBox;
  } | null>(null);

  const activeBox = zones[activeKey] ?? null;

  const updateBox = (key: ZoneKey, next: PercentBox | null) => {
    setZones((z) => ({ ...z, [key]: next }));
  };

  const handleStagePointerDown = (key: ZoneKey, e: React.PointerEvent) => {
    e.stopPropagation();
    const box = zones[key];
    if (!box) return;
    setActiveKey(key);
    dragRef.current = {
      key,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origBox: box,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dxPct = ((e.clientX - dragRef.current.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragRef.current.startClientY) / rect.height) * 100;
    const ob = dragRef.current.origBox;
    const nx = Math.max(0, Math.min(100 - ob.w, Math.round((ob.x + dxPct) * 10) / 10));
    const ny = Math.max(0, Math.min(100 - ob.h, Math.round((ob.y + dyPct) * 10) / 10));
    updateBox(dragRef.current.key, { ...ob, x: nx, y: ny });
  };

  const handleStagePointerUp = () => {
    dragRef.current = null;
  };

  const handleReDetect = async () => {
    setReDetecting(true);
    try {
      const res = await detectTemplateZonesFromImage(frameUrl);
      setZones(res.zones);
    } finally {
      setReDetecting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onCancel} style={{ zIndex: 90 }}>
      <div
        className="modal-sheet"
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ui-card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#5b21b6' }}>
            <Sparkles size={16} /> {title}
          </span>
          <button type="button" className="icon-btn" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            background: '#f5f3ff',
            border: '1px solid #ddd6fe',
            borderRadius: 9,
            padding: '7px 10px',
            marginBottom: 10,
            fontSize: 12,
          }}
        >
          <span style={{ fontWeight: 700, color: '#5b21b6' }}>
            {METHOD_LABELS[zones.detectionMethod]} — Check & drag boxes if needed
          </span>
          <button
            type="button"
            className="ui-pill"
            style={{ minHeight: 26, padding: '2px 9px', fontSize: 11 }}
            onClick={() => void handleReDetect()}
          >
            <RefreshCw size={11} /> {reDetecting ? 'Scanning…' : 'Re-Auto Detect'}
          </button>
        </div>

        {/* Interactive Overlay Stage */}
        <div
          ref={stageRef}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          style={{
            position: 'relative',
            width: '100%',
            background: 'repeating-conic-gradient(#1f2937 0% 25%, #111827 0% 50%) 50% / 16px 16px',
            borderRadius: 10,
            overflow: 'hidden',
            border: '1px solid #d1d5db',
            marginBottom: 10,
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          <img
            src={frameUrl}
            alt="Frame layout preview"
            style={{ display: 'block', width: '100%', height: 'auto', pointerEvents: 'none' }}
          />
          {(Object.keys(ZONE_META) as ZoneKey[]).map((key) => {
            const box = zones[key];
            if (!box) return null;
            const meta = ZONE_META[key];
            const isSel = activeKey === key;
            return (
              <div
                key={key}
                onPointerDown={(e) => handleStagePointerDown(key, e)}
                style={{
                  position: 'absolute',
                  left: `${box.x}%`,
                  top: `${box.y}%`,
                  width: `${box.w}%`,
                  height: `${box.h}%`,
                  background: meta.bg,
                  border: `2px ${isSel ? 'solid' : 'dashed'} ${meta.color}`,
                  boxShadow: isSel ? `0 0 0 2px #fff, 0 4px 12px rgba(0,0,0,0.45)` : undefined,
                  cursor: 'move',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'flex-start',
                  padding: 3,
                }}
              >
                <span
                  style={{
                    background: meta.color,
                    color: '#fff',
                    fontSize: 9.5,
                    fontWeight: 800,
                    padding: '1px 5px',
                    borderRadius: 4,
                    lineHeight: 1.2,
                  }}
                >
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Zone Selector & Quick Sliders */}
        <div className="zone-strip" style={{ marginBottom: 8 }}>
          {(Object.keys(ZONE_META) as ZoneKey[]).map((key) => {
            const exists = Boolean(zones[key]);
            return (
              <button
                key={key}
                type="button"
                className={`ui-pill ${activeKey === key ? 'active' : ''}`}
                style={{ fontSize: 11, padding: '4px 10px', opacity: exists ? 1 : 0.6 }}
                onClick={() => {
                  if (!exists) {
                    const def: PercentBox =
                      key === 'pipMedia'
                        ? { x: 4, y: 14, w: 28, h: 32 }
                        : key === 'topBar'
                          ? { x: 0, y: 0, w: 100, h: 9 }
                          : key === 'lowerHeadline'
                            ? { x: 2, y: 80, w: 96, h: 11 }
                            : key === 'ticker'
                              ? { x: 0, y: 92, w: 100, h: 8 }
                              : { x: 4, y: 12, w: 92, h: 66 };
                    updateBox(key, def);
                  }
                  setActiveKey(key);
                }}
              >
                {ZONE_META[key].label} {exists ? '✓' : '+ Add'}
              </button>
            );
          })}
        </div>

        {activeBox && (
          <div className="ui-card" style={{ padding: 10, marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 12.5 }}>{ZONE_META[activeKey].label} Position & Size (%)</strong>
              {activeKey !== 'mainMedia' && (
                <button
                  type="button"
                  className="ui-btn"
                  style={{ minHeight: 26, padding: '2px 8px', fontSize: 11 }}
                  onClick={() => updateBox(activeKey, null)}
                >
                  Disable Box
                </button>
              )}
            </div>
            <div className="ui-grid-2">
              <div className="ui-field" style={{ marginBottom: 4 }}>
                <label>Left (X): {activeBox.x}%</label>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={0.5}
                  value={activeBox.x}
                  onChange={(e) => updateBox(activeKey, { ...activeBox, x: parseFloat(e.target.value) })}
                />
              </div>
              <div className="ui-field" style={{ marginBottom: 4 }}>
                <label>Top (Y): {activeBox.y}%</label>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={0.5}
                  value={activeBox.y}
                  onChange={(e) => updateBox(activeKey, { ...activeBox, y: parseFloat(e.target.value) })}
                />
              </div>
              <div className="ui-field" style={{ marginBottom: 0 }}>
                <label>Width: {activeBox.w}%</label>
                <input
                  type="range"
                  min={6}
                  max={100}
                  step={0.5}
                  value={activeBox.w}
                  onChange={(e) => updateBox(activeKey, { ...activeBox, w: parseFloat(e.target.value) })}
                />
              </div>
              <div className="ui-field" style={{ marginBottom: 0 }}>
                <label>Height: {activeBox.h}%</label>
                <input
                  type="range"
                  min={4}
                  max={100}
                  step={0.5}
                  value={activeBox.h}
                  onChange={(e) => updateBox(activeKey, { ...activeBox, h: parseFloat(e.target.value) })}
                />
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(zones.chromaGreenCutout)}
              onChange={(e) => setZones((z) => ({ ...z, chromaGreenCutout: e.target.checked }))}
            />
            Auto-remove Green-Screen Placeholder from Frame Image
          </label>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="ui-btn" style={{ flex: 1 }} onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn primary"
            style={{ flex: 2, background: '#6d28d9' }}
            onClick={() => onConfirm({ ...zones, verified: true })}
          >
            <CheckCircle2 size={15} /> Confirm & Use Detected Zones
          </button>
        </div>
      </div>
    </div>
  );
};
