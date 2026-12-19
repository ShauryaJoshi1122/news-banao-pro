import { RESOLUTION_MAP } from '../templates/presets';
import { ChromaKeyConfig, EditableTarget, MediaFitMode, NewsProjectState, PercentBox } from '../types';

export interface RenderMediaSources {
  mainImage: HTMLImageElement | null;
  slideshowImages: HTMLImageElement[];
  mainVideo: HTMLVideoElement | null;
  pipImage: HTMLImageElement | null;
  pipVideo: HTMLVideoElement | null;
  logoImage: HTMLImageElement | null;
  frameImage: HTMLImageElement | HTMLCanvasElement | null;
  stickerImage: HTMLImageElement | null;
  introImage?: HTMLImageElement | null;
  introVideo?: HTMLVideoElement | null;
  outroImage?: HTMLImageElement | null;
  outroVideo?: HTMLVideoElement | null;
  sequenceImages?: Record<string, HTMLImageElement>;
  templateStickerImages?: Record<string, HTMLImageElement>;
}

export interface RenderOptions {
  totalDurationSec?: number | null;
  forcePhase?: 'intro' | 'outro' | null;
  overrideDims?: { width: number; height: number } | null;
}

export function getSequenceTotalSeconds(project: NewsProjectState): number {
  const io = project.introOutro;
  const introDur = io?.introEnabled
    ? Math.max(1, io.introDurationSec || 2.5)
    : project.effects?.breakingIntro
      ? 2.1
      : 0;
  const seq =
    project.sequenceEnabled && project.templateSequence && project.templateSequence.length > 0
      ? project.templateSequence
      : null;
  const bodyDur = seq
    ? seq.reduce((sum, s) => sum + Math.max(2, s.durationSec || 5), 0)
    : 12;
  const outroDur = io?.outroEnabled ? Math.max(1, io.outroDurationSec || 3) : 0;
  return Math.round((introDur + bodyDur + outroDur) * 10) / 10;
}

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CanvasLayoutBoxes {
  W: number;
  H: number;
  framePad: number;
  topBar: RectBox | null;
  logo: RectBox | null;
  liveBadge: RectBox | null;
  infoWidget: RectBox | null;
  mainMedia: RectBox | null;
  pipMedia: RectBox | null;
  storyPanel: RectBox | null;
  dualCaptions: RectBox | null;
  lowerHeadline: RectBox | null;
  ticker: RectBox | null;
  lBand: RectBox | null;
}

let chromaCanvas: HTMLCanvasElement | null = null;
let chromaCtx: CanvasRenderingContext2D | null = null;
let chromaLastSourceRef: HTMLImageElement | null = null;
let chromaCacheKey = '';
let chromaCacheCanvas: HTMLCanvasElement | null = null;
let chromaCacheCtx: CanvasRenderingContext2D | null = null;

let blurCanvas: HTMLCanvasElement | null = null;
let blurCtx: CanvasRenderingContext2D | null = null;
let blurLastSourceRef: HTMLImageElement | null = null;
let blurImgCacheKey = '';
let blurImgCacheCanvas: HTMLCanvasElement | null = null;
let blurImgCacheCtx: CanvasRenderingContext2D | null = null;

let studioGridCacheKey = '';
let studioGridCacheCanvas: HTMLCanvasElement | null = null;
let studioGridCacheCtx: CanvasRenderingContext2D | null = null;

let tickerStripKey = '';
let tickerStripPhraseW = 240;
let tickerStripCanvas: HTMLCanvasElement | null = null;
let tickerStripCtx: CanvasRenderingContext2D | null = null;

let overlayCacheKey = '';
let overlayCacheCanvas: HTMLCanvasElement | null = null;
let overlayCacheCtx: CanvasRenderingContext2D | null = null;
let lastOverlayLogoRef: HTMLImageElement | null = null;
let lastOverlayFrameRef: HTMLImageElement | HTMLCanvasElement | null = null;
let lastOverlayStickerRef: HTMLImageElement | null = null;
let lastOverlayTopBarRef: NewsProjectState['topBar'] | null = null;
let lastOverlayChannelRef: NewsProjectState['channel'] | null = null;
let lastOverlayHeadlineRef: NewsProjectState['headline'] | null = null;
let lastOverlayLBandRef: NewsProjectState['lBand'] | null = null;
let lastOverlayWatermarkRef: NewsProjectState['watermark'] | null = null;
let lastOverlayTextLayersRef: NewsProjectState['textLayers'] | null = null;
let lastOverlayInfoWidgetRef: NewsProjectState['infoWidget'] | null = null;
let lastOverlayCustomZonesRef: NewsProjectState['customZones'] | undefined = undefined;
let overlaySeqVersion = 0;

function isOverlayCacheValid(
  project: NewsProjectState,
  boxes: CanvasLayoutBoxes,
  sources: RenderMediaSources,
  clockText: string
): boolean {
  const scalarKey = `${boxes.W}x${boxes.H}|${project.layoutVariant}|${project.frameStyle}|${clockText}|${boxes.pipMedia?.x ?? -1},${boxes.pipMedia?.w ?? -1}|${boxes.mainMedia?.x ?? -1},${boxes.mainMedia?.w ?? -1}|${boxes.storyPanel?.x ?? -1},${boxes.storyPanel?.w ?? -1}|${overlaySeqVersion}`;
  if (
    overlayCacheKey === scalarKey &&
    lastOverlayLogoRef === sources.logoImage &&
    lastOverlayFrameRef === sources.frameImage &&
    lastOverlayStickerRef === sources.stickerImage &&
    lastOverlayTopBarRef === project.topBar &&
    lastOverlayChannelRef === project.channel &&
    lastOverlayHeadlineRef === project.headline &&
    lastOverlayLBandRef === project.lBand &&
    lastOverlayWatermarkRef === project.watermark &&
    lastOverlayTextLayersRef === project.textLayers &&
    lastOverlayInfoWidgetRef === project.infoWidget &&
    lastOverlayCustomZonesRef === project.customZones
  ) {
    return true;
  }
  overlayCacheKey = scalarKey;
  lastOverlayLogoRef = sources.logoImage;
  lastOverlayFrameRef = sources.frameImage;
  lastOverlayStickerRef = sources.stickerImage;
  lastOverlayTopBarRef = project.topBar;
  lastOverlayChannelRef = project.channel;
  lastOverlayHeadlineRef = project.headline;
  lastOverlayLBandRef = project.lBand;
  lastOverlayWatermarkRef = project.watermark;
  lastOverlayTextLayersRef = project.textLayers;
  lastOverlayInfoWidgetRef = project.infoWidget;
  lastOverlayCustomZonesRef = project.customZones;
  return false;
}

let cachedClockBucket = -1;
let cachedClockStr = '';

function getCachedClockText(): string {
  const bucket = Math.floor(Date.now() / 10000);
  if (bucket !== cachedClockBucket) {
    cachedClockBucket = bucket;
    cachedClockStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return cachedClockStr;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getDrawableSize(el: HTMLImageElement | HTMLVideoElement): { w: number; h: number } {
  if (el instanceof HTMLVideoElement) {
    return { w: el.videoWidth || 0, h: el.videoHeight || 0 };
  }
  return { w: el.naturalWidth || 0, h: el.naturalHeight || 0 };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function pointInBox(px: number, py: number, b: RectBox | null): boolean {
  if (!b) return false;
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}

export function getCanvasLayoutBoxes(
  project: NewsProjectState,
  pipAspect = 0.75,
  overrideDims?: { width: number; height: number } | null
): CanvasLayoutBoxes {
  const dims = overrideDims ?? RESOLUTION_MAP[project.resolution] ?? { width: 1280, height: 720 };
  const W = dims.width;
  const H = dims.height;
  const isPortrait = H > W;

  const framePad =
    project.frameStyle === 'gold-festive' || project.frameStyle === 'tricolor-republic'
      ? Math.round(W * 0.026)
      : project.frameStyle !== 'none'
        ? Math.round(W * 0.014)
        : 0;
  const tickerH = project.ticker.enabled ? Math.round(H * (isPortrait ? 0.048 : 0.075)) : 0;
  const topBarH = project.topBar.enabled ? Math.round(H * (isPortrait ? 0.068 : 0.088)) : 0;
  const lBandW = project.lBand.enabled ? Math.round(W * (isPortrait ? 0.27 : 0.23)) : 0;

  const stageX = framePad + (project.lBand.enabled && project.lBand.side === 'left' ? lBandW : 0);
  const stageY = framePad + topBarH;
  const stageW = W - framePad * 2 - lBandW;
  const stageH = H - framePad * 2 - topBarH - tickerH;

  const lowerH = project.headline.enabled ? Math.round(H * (isPortrait ? 0.085 : 0.1)) : 0;
  const lowerY = H - framePad - tickerH - lowerH - 4;
  const lowerHeadline: RectBox | null = project.headline.enabled
    ? { x: framePad + 10, y: lowerY, w: W - framePad * 2 - 20, h: lowerH }
    : null;

  const ticker: RectBox | null =
    project.ticker.enabled && tickerH > 0
      ? { x: framePad, y: H - framePad - tickerH, w: W - framePad * 2, h: tickerH }
      : null;

  const topBar: RectBox | null =
    project.topBar.enabled && topBarH > 0
      ? { x: framePad, y: framePad, w: W - framePad * 2, h: topBarH }
      : null;

  const logoSize = Math.round((topBarH || Math.round(H * 0.085)) * 0.82);
  const logoX =
    project.channel.logoPosition === 'top-left' ? framePad + 12 : W - framePad - logoSize - 12;
  const logoY = topBar ? framePad + (topBarH - logoSize) / 2 : framePad + 12;
  const logo: RectBox = { x: logoX, y: logoY, w: logoSize, h: logoSize };

  const badgeTxt = project.channel.badgeText.trim();
  const liveBadge: RectBox | null = badgeTxt
    ? (() => {
        const bw = Math.max(84, Math.min(180, 38 + badgeTxt.length * 9));
        return {
          x: project.channel.logoPosition === 'top-left' ? W - framePad - bw - 12 : framePad + 12,
          y: topBar ? framePad + (topBarH - 28) / 2 : framePad + 12,
          w: bw,
          h: 28,
        };
      })()
    : null;

  const infoWidget: RectBox | null = project.infoWidget?.enabled
    ? {
        x: framePad + 14,
        y: (topBar ? framePad + topBarH : framePad) + 46,
        w: 170,
        h: 34,
      }
    : null;

  const lBand: RectBox | null = project.lBand.enabled
    ? {
        x: project.lBand.side === 'left' ? framePad : W - framePad - lBandW,
        y: framePad + topBarH,
        w: lBandW,
        h: stageH,
      }
    : null;

  let mainMedia: RectBox | null = null;
  let pipMedia: RectBox | null = null;
  let storyPanel: RectBox | null = null;
  let dualCaptions: RectBox | null = null;

  const v = project.layoutVariant;
  if (v === 'story-full') {
    storyPanel = {
      x: stageX + 14,
      y: stageY + 12,
      w: stageW - 28,
      h: stageH - lowerH - 18,
    };
  } else if (v === 'split-50' || v === 'dual-box' || v === 'reporter-split') {
    const leftRatio = v === 'reporter-split' ? 0.34 : 0.5;
    const gap = Math.round(W * 0.012);
    const leftW = Math.round((stageW - gap) * leftRatio);
    const rightW = stageW - gap - leftW;
    const boxH = v === 'dual-box' ? stageH - lowerH - Math.round(H * 0.075) : stageH - lowerH - 8;

    pipMedia = { x: stageX, y: stageY, w: leftW, h: boxH };
    mainMedia = { x: stageX + leftW + gap, y: stageY, w: rightW, h: boxH };

    if (v === 'dual-box' || v === 'reporter-split') {
      const capH = Math.round(H * 0.062);
      dualCaptions = { x: stageX, y: stageY + boxH + 4, w: stageW, h: capH };
    }
  } else if (v === 'right-story' || v === 'right-story-pip') {
    const gap = Math.round(W * 0.012);
    const leftW = Math.round((stageW - gap) * 0.56);
    const rightW = stageW - gap - leftW;
    const panelH = stageH - lowerH - 10;

    mainMedia = { x: stageX, y: stageY, w: leftW, h: panelH };
    storyPanel = { x: stageX + leftW + gap, y: stageY, w: rightW, h: panelH };
  } else {
    mainMedia = { x: stageX, y: stageY, w: stageW, h: stageH - lowerH - 6 };
  }

  if (
    project.pipMedia.enabled &&
    v !== 'split-50' &&
    v !== 'dual-box' &&
    v !== 'reporter-split'
  ) {
    const pipW = Math.round(W * (project.pipMedia.scale / 100));
    const pipH = Math.round(pipW * pipAspect);
    let px = stageX + stageW - pipW - 18;
    let py = H - framePad - tickerH - lowerH - 18 - pipH;

    if (project.pipMedia.position === 'bottom-left' || v === 'right-story-pip') {
      px = stageX + 16;
    } else if (project.pipMedia.position === 'top-right') {
      py = stageY + 14;
    } else if (project.pipMedia.position === 'split-left') {
      px = stageX + 16;
      py = stageY + 14;
    } else if (project.pipMedia.position === 'custom') {
      px = Math.round((project.pipMedia.x / 100) * (W - pipW));
      py = Math.round((project.pipMedia.y / 100) * (H - pipH - tickerH));
    }
    pipMedia = { x: px, y: py, w: pipW, h: pipH };
  }

  const pctToRect = (b: PercentBox): RectBox => ({
    x: Math.round((b.x / 100) * W),
    y: Math.round((b.y / 100) * H),
    w: Math.max(16, Math.round((b.w / 100) * W)),
    h: Math.max(16, Math.round((b.h / 100) * H)),
  });

  const cz = project.customZones;
  if (cz) {
    const cMain = cz.mainMedia ? pctToRect(cz.mainMedia) : mainMedia;
    const cPip = cz.pipMedia ? pctToRect(cz.pipMedia) : pipMedia;
    const cTop = project.topBar.enabled && cz.topBar ? pctToRect(cz.topBar) : topBar;
    const cHead = project.headline.enabled && cz.lowerHeadline ? pctToRect(cz.lowerHeadline) : lowerHeadline;
    const cTick = project.ticker.enabled && cz.ticker ? pctToRect(cz.ticker) : ticker;
    const cLogo = cz.logo ? pctToRect(cz.logo) : logo;
    const cLive = cz.liveBadge ? pctToRect(cz.liveBadge) : liveBadge;
    const cInfo = cz.infoWidget ? pctToRect(cz.infoWidget) : infoWidget;
    const cStory = cz.storyPanel ? pctToRect(cz.storyPanel) : storyPanel;
    return {
      W,
      H,
      framePad,
      topBar: cTop,
      logo: cLogo,
      liveBadge: cLive,
      infoWidget: cInfo,
      mainMedia: cMain,
      pipMedia: cPip,
      storyPanel: cStory,
      dualCaptions,
      lowerHeadline: cHead,
      ticker: cTick,
      lBand,
    };
  }

  return {
    W,
    H,
    framePad,
    topBar,
    logo,
    liveBadge,
    infoWidget,
    mainMedia,
    pipMedia,
    storyPanel,
    dualCaptions,
    lowerHeadline,
    ticker,
    lBand,
  };
}

export function hitTestCanvas(
  px: number,
  py: number,
  project: NewsProjectState
): EditableTarget {
  const boxes = getCanvasLayoutBoxes(project);

  // Check floating text layers from top to bottom
  for (let i = project.textLayers.length - 1; i >= 0; i--) {
    const l = project.textLayers[i];
    const lx = (l.x / 100) * boxes.W;
    const ly = (l.y / 100) * boxes.H;
    const hitW = Math.max(180, l.text.length * l.fontSize * 0.55);
    const hitH = l.fontSize * 1.5;
    if (Math.abs(px - lx) <= hitW / 2 && Math.abs(py - ly) <= hitH / 2) {
      return { kind: 'text-layer', id: l.id };
    }
  }

  // Check custom draggable sticker image
  if (project.watermark.imageUrl) {
    const sw = Math.round(boxes.W * (project.watermark.imageScale / 100));
    const sx = (project.watermark.imageX / 100) * boxes.W - sw / 2;
    const sy = (project.watermark.imageY / 100) * boxes.H - sw / 2;
    if (px >= sx && px <= sx + sw && py >= sy && py <= sy + sw) {
      return { kind: 'sticker-image' };
    }
  }

  if (pointInBox(px, py, boxes.logo)) return { kind: 'logo' };
  if (pointInBox(px, py, boxes.liveBadge)) return { kind: 'live-badge' };
  if (pointInBox(px, py, boxes.infoWidget)) return { kind: 'info-widget' };
  if (pointInBox(px, py, boxes.topBar)) return { kind: 'top-bar' };
  if (pointInBox(px, py, boxes.ticker)) return { kind: 'ticker' };
  if (pointInBox(px, py, boxes.lowerHeadline)) return { kind: 'lower-headline' };
  if (pointInBox(px, py, boxes.dualCaptions)) return { kind: 'dual-captions' };
  if (pointInBox(px, py, boxes.lBand)) return { kind: 'lband' };
  if (pointInBox(px, py, boxes.pipMedia)) return { kind: 'pip-media' };
  if (pointInBox(px, py, boxes.storyPanel)) return { kind: 'story-panel' };
  return { kind: 'main-media' };
}

function drawMediaInRect(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  b: RectBox,
  fitMode: MediaFitMode,
  filterStr = 'none',
  kenBurns: 'none' | 'zoom-in' | 'zoom-out' | 'pan' = 'none',
  timeSec = 0
): void {
  const { w: sw, h: sh } = getDrawableSize(source);
  if (!sw || !sh) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();

  // Compute subtle looping Ken Burns transform for still photos
  let kbScale = 1;
  let kbShiftX = 0;
  if (kenBurns !== 'none' && source instanceof HTMLImageElement) {
    const cycle = 0.5 - 0.5 * Math.cos((timeSec * Math.PI) / 6); // smooth 12s loop 0..1..0
    if (kenBurns === 'zoom-in') kbScale = 1 + cycle * 0.14;
    else if (kenBurns === 'zoom-out') kbScale = 1.14 - cycle * 0.14;
    else if (kenBurns === 'pan') {
      kbScale = 1.12;
      kbShiftX = (cycle - 0.5) * b.w * 0.09;
    }
  }

  if (fitMode === 'blur-bg') {
    const coverScale = Math.max(b.w / sw, b.h / sh);
    const cw = sw * coverScale;
    const ch = sh * coverScale;
    const isStill = source instanceof HTMLImageElement;
    const blurFilter = `blur(5px) brightness(0.55) ${filterStr === 'none' ? '' : filterStr}`.trim();

    if (isStill) {
      const key = `${Math.round(b.w)}|${Math.round(b.h)}|${blurFilter}`;
      if (!blurImgCacheCanvas) {
        blurImgCacheCanvas = document.createElement('canvas');
        blurImgCacheCtx = blurImgCacheCanvas.getContext('2d');
      }
      if ((blurLastSourceRef !== source || blurImgCacheKey !== key) && blurImgCacheCtx) {
        blurLastSourceRef = source;
        blurImgCacheKey = key;
        const bw = Math.max(96, Math.min(220, Math.round(b.w * 0.2)));
        const bh = Math.max(64, Math.round((bw * b.h) / Math.max(1, b.w)));
        blurImgCacheCanvas.width = bw;
        blurImgCacheCanvas.height = bh;
        blurImgCacheCtx.save();
        blurImgCacheCtx.clearRect(0, 0, bw, bh);
        blurImgCacheCtx.filter = blurFilter;
        const sScale = Math.max(bw / sw, bh / sh);
        const dcw = sw * sScale;
        const dch = sh * sScale;
        blurImgCacheCtx.drawImage(source, (bw - dcw) / 2, (bh - dch) / 2, dcw, dch);
        blurImgCacheCtx.restore();
      }
      if (blurImgCacheCanvas) {
        ctx.drawImage(blurImgCacheCanvas, b.x, b.y, b.w, b.h);
      }
    } else {
      if (!blurCanvas) {
        blurCanvas = document.createElement('canvas');
        blurCtx = blurCanvas.getContext('2d');
      }
      const bw = Math.max(96, Math.min(200, Math.round(b.w * 0.18)));
      const bh = Math.max(64, Math.round((bw * b.h) / Math.max(1, b.w)));
      if (blurCanvas.width !== bw || blurCanvas.height !== bh) {
        blurCanvas.width = bw;
        blurCanvas.height = bh;
      }
      if (blurCtx) {
        blurCtx.save();
        blurCtx.clearRect(0, 0, bw, bh);
        blurCtx.filter = blurFilter;
        const sScale = Math.max(bw / sw, bh / sh);
        const dcw = sw * sScale;
        const dch = sh * sScale;
        blurCtx.drawImage(source, (bw - dcw) / 2, (bh - dch) / 2, dcw, dch);
        blurCtx.restore();
        ctx.drawImage(blurCanvas, b.x, b.y, b.w, b.h);
      } else {
        ctx.save();
        ctx.filter = `blur(18px) brightness(0.55) ${filterStr === 'none' ? '' : filterStr}`.trim();
        ctx.drawImage(source, b.x + (b.w - cw) / 2, b.y + (b.h - ch) / 2, cw, ch);
        ctx.restore();
      }
    }

    const containScale = Math.min(b.w / sw, b.h / sh) * kbScale;
    const fw = sw * containScale;
    const fh = sh * containScale;
    ctx.filter = filterStr;
    ctx.drawImage(source, b.x + (b.w - fw) / 2 + kbShiftX, b.y + (b.h - fh) / 2, fw, fh);
  } else {
    const scale =
      (fitMode === 'cover' ? Math.max(b.w / sw, b.h / sh) : Math.min(b.w / sw, b.h / sh)) *
      kbScale;
    const dw = sw * scale;
    const dh = sh * scale;
    if (fitMode === 'contain') {
      ctx.fillStyle = '#111318';
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
    ctx.filter = filterStr;
    ctx.drawImage(source, b.x + (b.w - dw) / 2 + kbShiftX, b.y + (b.h - dh) / 2, dw, dh);
  }
  ctx.restore();
}

function drawEmptyMediaPlaceholder(
  ctx: CanvasRenderingContext2D,
  b: RectBox,
  label: string,
  greenTint = false,
  animatedStudio = false,
  timeSec = 0,
  accentColor = '#dc2626'
): void {
  ctx.save();
  if (animatedStudio && !greenTint) {
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();

    const gridW = Math.max(1, Math.round(b.w));
    const gridH = Math.max(1, Math.round(b.h));
    const gKey = `${gridW}x${gridH}`;
    if (!studioGridCacheCanvas) {
      studioGridCacheCanvas = document.createElement('canvas');
      studioGridCacheCtx = studioGridCacheCanvas.getContext('2d');
    }
    if (studioGridCacheKey !== gKey && studioGridCacheCtx) {
      studioGridCacheKey = gKey;
      studioGridCacheCanvas.width = gridW;
      studioGridCacheCanvas.height = gridH;
      const gctx = studioGridCacheCtx;
      const grad = gctx.createLinearGradient(0, 0, gridW, gridH);
      grad.addColorStop(0, '#091124');
      grad.addColorStop(0.55, '#132247');
      grad.addColorStop(1, '#0b101e');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, gridW, gridH);

      gctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
      gctx.lineWidth = 1;
      const step = Math.max(36, Math.round(gridW / 16));
      for (let x = 0; x < gridW; x += step) {
        gctx.beginPath();
        gctx.moveTo(x, 0);
        gctx.lineTo(x, gridH);
        gctx.stroke();
      }
      for (let y = 0; y < gridH; y += step) {
        gctx.beginPath();
        gctx.moveTo(0, y);
        gctx.lineTo(gridW, y);
        gctx.stroke();
      }
    }
    if (studioGridCacheCanvas) {
      ctx.drawImage(studioGridCacheCanvas, b.x, b.y, b.w, b.h);
    }

    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.48;
    const maxR = Math.min(b.w, b.h) * 0.36;
    for (let i = 0; i < 3; i++) {
      const phase = (timeSec * 0.25 + i * 0.33) % 1;
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = (1 - phase) * 0.28;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * (0.25 + phase * 0.9), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = greenTint ? '#16a34a' : '#1b1b1d';
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

  if (label) {
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.font = `700 ${Math.max(13, Math.round(Math.min(b.w, b.h) * 0.052))}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h * 0.32);
  }
  ctx.restore();
}

function drawChromaKeyedSource(
  source: HTMLImageElement | HTMLVideoElement,
  targetW: number,
  targetH: number,
  chroma: ChromaKeyConfig,
  fastMode = true
): HTMLCanvasElement {
  const maxProc = fastMode ? 360 : 480;
  const procW = Math.min(maxProc, Math.max(140, Math.round(targetW)));
  const procH = Math.max(90, Math.round((procW * targetH) / Math.max(1, targetW)));
  const isStill = source instanceof HTMLImageElement;

  if (isStill) {
    const key = `${procW}x${procH}|${chroma.enabled}|${chroma.color}|${chroma.similarity}|${chroma.smoothness}`;
    if (chromaLastSourceRef === source && chromaCacheKey === key && chromaCacheCanvas) {
      return chromaCacheCanvas;
    }
    if (!chromaCacheCanvas) {
      chromaCacheCanvas = document.createElement('canvas');
      chromaCacheCtx = chromaCacheCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (chromaCacheCanvas.width !== procW || chromaCacheCanvas.height !== procH) {
      chromaCacheCanvas.width = procW;
      chromaCacheCanvas.height = procH;
    }
    chromaLastSourceRef = source;
    chromaCacheKey = key;
    const cctx = chromaCacheCtx!;
    cctx.clearRect(0, 0, procW, procH);
    cctx.drawImage(source, 0, 0, procW, procH);
    if (chroma.enabled) {
      applyChromaKeyPixels(cctx, procW, procH, chroma);
    }
    return chromaCacheCanvas;
  }

  if (!chromaCanvas) {
    chromaCanvas = document.createElement('canvas');
    chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (chromaCanvas.width !== procW || chromaCanvas.height !== procH) {
    chromaCanvas.width = procW;
    chromaCanvas.height = procH;
  }
  const ctx = chromaCtx!;
  ctx.clearRect(0, 0, procW, procH);
  ctx.drawImage(source, 0, 0, procW, procH);

  if (chroma.enabled) {
    applyChromaKeyPixels(ctx, procW, procH, chroma);
  }
  return chromaCanvas;
}

function applyChromaKeyPixels(
  ctx: CanvasRenderingContext2D,
  procW: number,
  procH: number,
  chroma: ChromaKeyConfig
): void {
  const imgData = ctx.getImageData(0, 0, procW, procH);
  const data = imgData.data;
  const [kr, kg, kb] = hexToRgb(chroma.color);
  const simDist = (chroma.similarity / 100) * 255;
  const smoothDist = Math.max(4, (chroma.smoothness / 100) * 175);
  const outerDist = simDist + smoothDist;
  const simDistSq = simDist * simDist;
  const outerDistSq = outerDist * outerDist;
  const spillGreen = kg > kr + 20 && kg > kb + 20;

  const invSmooth = 1 / smoothDist;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dr = r - kr;
    const dg = g - kg;
    const db = b - kb;
    const distSq = dr * dr + dg * dg + db * db;
    if (distSq < simDistSq) {
      data[i + 3] = 0;
    } else if (distSq < outerDistSq) {
      const dist = Math.sqrt(distSq);
      const alphaFactor = (dist - simDist) * invSmooth;
      data[i + 3] = (data[i + 3] * alphaFactor) | 0;
      if (spillGreen) {
        const rbMax = r > b ? r : b;
        if (g > rbMax) {
          data[i + 1] = (g * alphaFactor + rbMax * (1 - alphaFactor)) | 0;
        }
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

const wrapCache = new Map<string, string[]>();
const measureCache = new Map<string, number>();

function measureCached(ctx: CanvasRenderingContext2D, keyText: string): number {
  const key = `${ctx.font}|${keyText}`;
  const hit = measureCache.get(key);
  if (hit !== undefined) return hit;
  const w = ctx.measureText(keyText).width;
  if (measureCache.size > 64) measureCache.clear();
  measureCache.set(key, w);
  return w;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cacheKey = `${ctx.font}|${Math.round(maxWidth)}|${maxLines}|${text}`;
  const cached = wrapCache.get(cacheKey);
  if (cached) return cached;

  const paragraphs = text.split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
  if (!paragraphs.length) return [];
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (lines.length < maxLines) {
      lines.push(current);
    }
    if (lines.length >= maxLines) break;
  }

  if (lines.length === maxLines) {
    const lastIdx = lines.length - 1;
    if (ctx.measureText(lines[lastIdx]).width > maxWidth) {
      while (ctx.measureText(`${lines[lastIdx]}…`).width > maxWidth && lines[lastIdx].length > 4) {
        lines[lastIdx] = lines[lastIdx].slice(0, -1);
      }
      lines[lastIdx] = `${lines[lastIdx].trim()}…`;
    }
  }
  if (wrapCache.size > 64) wrapCache.clear();
  wrapCache.set(cacheKey, lines);
  return lines;
}

function drawStoryPanel(
  ctx: CanvasRenderingContext2D,
  b: RectBox,
  project: NewsProjectState
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  drawRoundedRect(ctx, b.x + 3, b.y + 4, b.w, b.h, 10);
  ctx.fill();

  const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
  grad.addColorStop(0, project.headline.storyBgTop);
  grad.addColorStop(1, project.headline.storyBgBottom);
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.stroke();

  // Top studio banner strip inside Story Panel
  const ribbonH = Math.max(26, Math.round(Math.min(b.w, b.h) * 0.1));
  ctx.save();
  drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(b.x, b.y, b.w, ribbonH);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(b.x, b.y + ribbonH - 2, b.w, 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(11, Math.round(ribbonH * 0.48))}px Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (project.headline.badgeLabel || 'BREAKING STORY').toUpperCase(),
    b.x + b.w / 2,
    b.y + ribbonH / 2
  );
  ctx.restore();

  const fontSize = Math.max(
    14,
    Math.round(Math.min(b.w, b.h) * 0.085 * project.headline.storyFontSize)
  );
  ctx.font = `700 ${fontSize}px "${project.headline.fontFamily}", Inter, sans-serif`;
  ctx.textAlign = project.headline.storyAlign;
  ctx.textBaseline = 'top';

  const bodyTop = b.y + ribbonH + 10;
  const bodyH = Math.max(40, b.h - ribbonH - 20);
  const lines = wrapTextLines(ctx, project.headline.storyBody, b.w - 36, 7);
  const lineH = fontSize * 1.38;
  const startY = bodyTop + Math.max(8, (bodyH - lines.length * lineH) / 2);
  const tx =
    project.headline.storyAlign === 'left'
      ? b.x + 18
      : project.headline.storyAlign === 'right'
        ? b.x + b.w - 18
        : b.x + b.w / 2;

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  lines.forEach((line, idx) => {
    ctx.fillText(line, tx + 1.5, startY + idx * lineH + 1.5);
  });
  ctx.fillStyle = project.headline.storyTextColor;
  lines.forEach((line, idx) => {
    ctx.fillText(line, tx, startY + idx * lineH);
  });

  ctx.restore();
}

function drawDecorativeFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  style: NewsProjectState['frameStyle']
): void {
  if (style === 'none') return;
  ctx.save();
  if (style === 'gold-festive') {
    const borderGrad = ctx.createLinearGradient(0, 0, W, H);
    borderGrad.addColorStop(0, '#38bdf8');
    borderGrad.addColorStop(0.45, '#fde047');
    borderGrad.addColorStop(1, '#f59e0b');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.032);
    ctx.strokeRect(0, 0, W, H);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(
      Math.round(W * 0.025),
      Math.round(H * 0.035),
      W - Math.round(W * 0.05),
      H - Math.round(H * 0.07)
    );
  } else if (style === 'news-red') {
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.026);
    ctx.strokeRect(0, 0, W, H);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.round(W * 0.015), Math.round(H * 0.02), W - Math.round(W * 0.03), H - Math.round(H * 0.04));
  } else if (style === 'prime-gold') {
    ctx.strokeStyle = '#0a1633';
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.028);
    ctx.strokeRect(0, 0, W, H);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.round(W * 0.016), Math.round(H * 0.022), W - Math.round(W * 0.032), H - Math.round(H * 0.044));
  } else if (style === 'express-yellow') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.028);
    ctx.strokeRect(0, 0, W, H);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.round(W * 0.016), Math.round(H * 0.022), W - Math.round(W * 0.032), H - Math.round(H * 0.044));
  } else if (style === 'tricolor-republic') {
    const triGrad = ctx.createLinearGradient(0, 0, 0, H);
    triGrad.addColorStop(0, '#f97316');
    triGrad.addColorStop(0.5, '#f8fafc');
    triGrad.addColorStop(1, '#16a34a');
    ctx.strokeStyle = triGrad;
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.03);
    ctx.strokeRect(0, 0, W, H);
  } else if (style === 'studio-border') {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.014);
    ctx.strokeRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawBroadcastEndCard(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  title: string,
  subtitle: string,
  channelName: string,
  accentColor: string,
  logoImage: HTMLImageElement | null,
  mediaImg: HTMLImageElement | null | undefined,
  mediaVid: HTMLVideoElement | null | undefined,
  progress: number,
  timeSec: number,
  isOutro: boolean
): void {
  const alpha = progress < 0.14 ? progress / 0.14 : progress > 0.85 && !isOutro ? (1 - progress) / 0.15 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const readyVid = mediaVid && mediaVid.readyState >= 2 ? mediaVid : null;
  const customSrc = readyVid || (mediaImg && mediaImg.naturalWidth > 0 ? mediaImg : null);
  if (customSrc) {
    drawMediaInRect(ctx, customSrc, { x: 0, y: 0, w: W, h: H }, 'cover', 'none', 'zoom-in', timeSec);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, isOutro ? '#0f172a' : '#7f1d1d');
    grad.addColorStop(0.52, accentColor);
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Animated diagonal shimmer sweep
  const sweep = ((timeSec * 0.65) % 1.5) * W - W * 0.25;
  const sweepGrad = ctx.createLinearGradient(sweep, 0, sweep + W * 0.22, H);
  sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sweepGrad.addColorStop(0.5, 'rgba(255,255,255,0.14)');
  sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(0, 0, W, H);

  if (!customSrc) {
    const minSide = Math.min(W, H);
    const scalePulse = isOutro ? 1 : 0.94 + 0.06 * Math.sin(timeSec * 7);
    ctx.translate(W / 2, H / 2);
    ctx.scale(scalePulse, scalePulse);

    if (logoImage && logoImage.naturalWidth > 0) {
      const ls = Math.round(minSide * 0.17);
      const lw = Math.round(ls * 1.45);
      ctx.save();
      ctx.fillStyle = '#040a14';
      drawRoundedRect(ctx, -lw / 2, -Math.round(minSide * 0.28), lw, ls, 14);
      ctx.fill();
      ctx.clip();
      const s = Math.min((lw - 10) / logoImage.naturalWidth, (ls - 8) / logoImage.naturalHeight);
      const dw = logoImage.naturalWidth * s;
      const dh = logoImage.naturalHeight * s;
      ctx.drawImage(logoImage, -dw / 2, -Math.round(minSide * 0.28) + (ls - dh) / 2, dw, dh);
      ctx.restore();
    }

    const boxW = Math.round(Math.min(W * 0.84, 520));
    const boxH = Math.round(minSide * 0.21);
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, -boxW / 2, -boxH / 2 + 12, boxW, boxH, 14);
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.font = `900 ${Math.max(22, Math.round(boxH * 0.34))}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((title || (isOutro ? 'THANKS FOR WATCHING' : 'BREAKING NEWS')).slice(0, 26), 0, -boxH * 0.04 + 12, boxW - 28);

    ctx.fillStyle = '#7f1d1d';
    ctx.font = `800 ${Math.max(13, Math.round(boxH * 0.16))}px Inter, sans-serif`;
    ctx.fillText((subtitle || channelName).toUpperCase().slice(0, 40), 0, boxH * 0.25 + 12, boxW - 28);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `800 ${Math.max(13, Math.round(minSide * 0.028))}px Inter, sans-serif`;
    ctx.fillText(channelName.toUpperCase(), 0, boxH / 2 + 34);
  }
  ctx.restore();
}

export function renderNewsFrame(
  ctx: CanvasRenderingContext2D,
  rawProject: NewsProjectState,
  sources: RenderMediaSources,
  timeMs: number,
  selectedTarget: EditableTarget | null = null,
  showSafeGuides = false,
  fastMode = true,
  options?: RenderOptions
): void {
  const timeSec = timeMs / 1000;
  const io = rawProject.introOutro;
  const introDur = io?.introEnabled
    ? Math.max(1, io.introDurationSec || 2.5)
    : rawProject.effects?.breakingIntro
      ? 2.1
      : 0;
  const outroDur = io?.outroEnabled ? Math.max(1, io.outroDurationSec || 3) : 0;
  const seqList =
    rawProject.sequenceEnabled && rawProject.templateSequence && rawProject.templateSequence.length > 0
      ? rawProject.templateSequence
      : null;

  // Determine multi-template active scene if sequenceEnabled
  let project = rawProject;
  let overrideSceneImg: HTMLImageElement | null = null;
  let sceneFadeAlpha = 0;

  if (seqList) {
    const bodyDur = seqList.reduce((sum, s) => sum + Math.max(2, s.durationSec || 5), 0);
    const totalCycle = introDur + bodyDur + outroDur;
    const cycleSec = totalCycle > 0 ? timeSec % totalCycle : timeSec;
    const bodySec = Math.max(0, cycleSec - introDur);

    let acc = 0;
    let activeItem = seqList[seqList.length - 1];
    let itemElapsed = 0;
    for (const item of seqList) {
      const d = Math.max(2, item.durationSec || 5);
      if (bodySec < acc + d) {
        activeItem = item;
        itemElapsed = bodySec - acc;
        break;
      }
      acc += d;
    }

    if (itemElapsed < 0.25) {
      sceneFadeAlpha = 1 - itemElapsed / 0.25;
    }
    if (activeItem.sceneMediaUrl && sources.sequenceImages?.[activeItem.id]) {
      overrideSceneImg = sources.sequenceImages[activeItem.id];
    }

    project = {
      ...rawProject,
      layoutVariant: activeItem.layoutVariant,
      frameStyle: activeItem.frameStyle,
      topBar: {
        ...rawProject.topBar,
        text: activeItem.topText || rawProject.topBar.text,
        bgColor: activeItem.accentColor || rawProject.topBar.bgColor,
      },
      headline: {
        ...rawProject.headline,
        badgeLabel: activeItem.headlineBadge || rawProject.headline.badgeLabel,
        title: activeItem.headlineTitle || rawProject.headline.title,
        storyBody: activeItem.storyBody || rawProject.headline.storyBody,
        badgeBg: activeItem.accentColor || rawProject.headline.badgeBg,
        bannerBg: activeItem.bannerBg || rawProject.headline.bannerBg,
        textColor: activeItem.bannerTextColor || rawProject.headline.textColor,
        storyBgTop: activeItem.accentColor || rawProject.headline.storyBgTop,
        captionBg: activeItem.accentColor || rawProject.headline.captionBg,
      },
      ticker: {
        ...rawProject.ticker,
        labelBg: activeItem.accentColor || rawProject.ticker.labelBg,
      },
      pipMedia: {
        ...rawProject.pipMedia,
        borderColor: activeItem.accentColor || rawProject.pipMedia.borderColor,
      },
    };
  }

  const mainSrc = overrideSceneImg
    ? overrideSceneImg
    : project.mainMedia.type === 'video' && sources.mainVideo && sources.mainVideo.readyState >= 2
      ? sources.mainVideo
      : project.mainMedia.type === 'image' && sources.mainImage
        ? sources.mainImage
        : null;

  const pipSrc =
    project.pipMedia.enabled &&
    (project.pipMedia.type === 'video' || project.pipMedia.type === 'camera') &&
    sources.pipVideo &&
    sources.pipVideo.readyState >= 2
      ? sources.pipVideo
      : project.pipMedia.enabled && project.pipMedia.type === 'image' && sources.pipImage
        ? sources.pipImage
        : null;

  const pipSize = pipSrc ? getDrawableSize(pipSrc) : { w: 4, h: 3 };
  const pipAspect = pipSize.w && pipSize.h ? pipSize.h / pipSize.w : 0.75;
  const boxes = getCanvasLayoutBoxes(project, pipAspect, options?.overrideDims);
  const { W, H, framePad } = boxes;
  const isPortrait = H > W;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = fastMode ? 'medium' : 'high';
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, W, H);

  // 1. Main Media Box (with optional video filter)
  const vf = project.videoFilter;
  const filterParts = [
    vf && vf.brightness !== 100 ? `brightness(${vf.brightness}%)` : '',
    vf && vf.contrast !== 100 ? `contrast(${vf.contrast}%)` : '',
    vf && vf.saturate !== 100 ? `saturate(${vf.saturate}%)` : '',
    vf && vf.preset === 'bw' ? 'grayscale(100%)' : '',
    vf && vf.preset === 'warm' ? 'sepia(22%)' : '',
  ].filter(Boolean);
  const filterStr = filterParts.length ? filterParts.join(' ') : 'none';

  if (boxes.mainMedia) {
    if (project.mainMedia.type === 'slideshow' && sources.slideshowImages.length > 0) {
      const imgs = sources.slideshowImages;
      const dur = Math.max(2, project.mainMedia.slideDurationSec || 4);
      const totalIdx = Math.floor(timeSec / dur);
      const curIdx = totalIdx % imgs.length;
      const nextIdx = (curIdx + 1) % imgs.length;
      const slideElapsed = timeSec - totalIdx * dur;
      const fadeWindow = 0.6;
      const kbMode = project.mainMedia.kenBurns ?? 'zoom-in';

      drawMediaInRect(ctx, imgs[curIdx], boxes.mainMedia, project.mainMedia.fitMode, filterStr, kbMode, timeSec);
      if (imgs.length > 1 && slideElapsed > dur - fadeWindow) {
        const fadeAlpha = (slideElapsed - (dur - fadeWindow)) / fadeWindow;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, fadeAlpha));
        drawMediaInRect(ctx, imgs[nextIdx], boxes.mainMedia, project.mainMedia.fitMode, filterStr, kbMode, timeSec);
        ctx.restore();
      }
    } else if (mainSrc) {
      drawMediaInRect(
        ctx,
        mainSrc,
        boxes.mainMedia,
        project.mainMedia.fitMode,
        filterStr,
        project.mainMedia.type === 'image' ? project.mainMedia.kenBurns ?? 'zoom-in' : 'none',
        timeSec
      );
    } else {
      drawEmptyMediaPlaceholder(
        ctx,
        boxes.mainMedia,
        'TAP TO ADD VIDEO / PHOTO',
        project.layoutVariant === 'pip-chroma',
        project.mainMedia.useStudioBackdrop,
        timeSec,
        project.headline.badgeBg
      );
    }
  }

  // 2. Split / Dual / Reporter / Floating PiP Media
  if (boxes.pipMedia && project.pipMedia.enabled) {
    const pb = boxes.pipMedia;
    const isSplitMode =
      project.layoutVariant === 'split-50' ||
      project.layoutVariant === 'dual-box' ||
      project.layoutVariant === 'reporter-split';

    if (isSplitMode) {
      if (pipSrc) {
        drawMediaInRect(ctx, pipSrc, pb, 'cover');
      } else {
        drawEmptyMediaPlaceholder(ctx, pb, 'ANCHOR / CLIP 2');
      }
    } else if (pipSrc) {
      ctx.save();
      if (project.pipMedia.chromaKey.enabled) {
        const keyed = drawChromaKeyedSource(pipSrc, pb.w, pb.h, project.pipMedia.chromaKey, fastMode);
        ctx.drawImage(keyed, pb.x, pb.y, pb.w, pb.h);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        drawRoundedRect(ctx, pb.x + 3, pb.y + 4, pb.w, pb.h, project.pipMedia.rounded ? 16 : 4);
        ctx.fill();
        drawRoundedRect(ctx, pb.x, pb.y, pb.w, pb.h, project.pipMedia.rounded ? 16 : 4);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.clip();
        drawMediaInRect(ctx, pipSrc, pb, 'cover');
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = project.pipMedia.borderColor;
        ctx.lineWidth = 4;
        drawRoundedRect(ctx, pb.x, pb.y, pb.w, pb.h, project.pipMedia.rounded ? 16 : 4);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      drawEmptyMediaPlaceholder(ctx, pb, 'ANCHOR PiP');
    }
  }

  // 3-11 Static Overlay Composite Cache (Includes Story Panel + Broadcast Overlays)
  const clockStr = getCachedClockText();
  if (seqList) {
    overlaySeqVersion = (overlaySeqVersion + 1) & 0x7fffffff;
  }
  if (!overlayCacheCanvas) {
    overlayCacheCanvas = document.createElement('canvas');
    overlayCacheCtx = overlayCacheCanvas.getContext('2d');
  }
  if (overlayCacheCanvas.width !== W || overlayCacheCanvas.height !== H) {
    overlayCacheCanvas.width = W;
    overlayCacheCanvas.height = H;
    overlayCacheKey = '';
  }

  const cacheHit = !seqList && isOverlayCacheValid(project, boxes, sources, clockStr);
  if (!cacheHit && overlayCacheCtx) {
    const octx = overlayCacheCtx;
    octx.clearRect(0, 0, W, H);

    // If template defines custom auto-detected zones, draw frameImage first so text bars sit crisply over it
    const frameHasDim =
      sources.frameImage &&
      (sources.frameImage instanceof HTMLImageElement
        ? sources.frameImage.naturalWidth > 0
        : sources.frameImage.width > 0);
    if (project.customZones && frameHasDim && sources.frameImage) {
      octx.drawImage(sources.frameImage, 0, 0, W, H);
    }

    // 2. Story Panel Box (Cached statically)
    if (boxes.storyPanel) {
      drawStoryPanel(octx, boxes.storyPanel, project);
    }

    // 4. Dual Captions / Reporter Name Strip
    if (boxes.dualCaptions && boxes.pipMedia && boxes.mainMedia) {
      const cb = boxes.dualCaptions;
      octx.save();
      octx.fillStyle = project.headline.captionBg;
      if (project.layoutVariant === 'dual-box') {
        octx.fillRect(boxes.pipMedia.x, cb.y, boxes.pipMedia.w, cb.h);
        octx.fillRect(boxes.mainMedia.x, cb.y, boxes.mainMedia.w, cb.h);
        octx.fillStyle = project.headline.captionTextColor;
        octx.font = `800 ${Math.round(cb.h * 0.46)}px "${project.headline.fontFamily}", Inter, sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText(
          project.headline.leftCaption || 'TYPE TEXT HERE',
          boxes.pipMedia.x + boxes.pipMedia.w / 2,
          cb.y + cb.h / 2
        );
        octx.fillText(
          project.headline.rightCaption || 'TYPE TEXT HERE',
          boxes.mainMedia.x + boxes.mainMedia.w / 2,
          cb.y + cb.h / 2
        );
      } else if (project.layoutVariant === 'reporter-split') {
        octx.fillRect(boxes.pipMedia.x, cb.y, boxes.pipMedia.w, cb.h);
        octx.fillStyle = project.headline.captionTextColor;
        octx.font = `800 ${Math.round(cb.h * 0.46)}px "${project.headline.fontFamily}", Inter, sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText(
          project.headline.leftCaption || project.channel.location || 'REPORTER',
          boxes.pipMedia.x + boxes.pipMedia.w / 2,
          cb.y + cb.h / 2
        );
      }
      octx.restore();
    }

    // 5. Top Header Bar Base
    if (boxes.topBar) {
      const tb = boxes.topBar;
      octx.save();
      octx.fillStyle = project.topBar.bgColor;
      octx.fillRect(tb.x, tb.y, tb.w, tb.h);

      const topSheen = octx.createLinearGradient(tb.x, tb.y, tb.x, tb.y + tb.h);
      topSheen.addColorStop(0, 'rgba(255,255,255,0.16)');
      topSheen.addColorStop(0.55, 'rgba(255,255,255,0)');
      topSheen.addColorStop(1, 'rgba(0,0,0,0.22)');
      octx.fillStyle = topSheen;
      octx.fillRect(tb.x, tb.y, tb.w, tb.h);
      octx.fillStyle = 'rgba(255,255,255,0.28)';
      octx.fillRect(tb.x, tb.y + tb.h - 2, tb.w, 2);

      octx.font = `900 ${Math.round(tb.h * 0.44 * project.topBar.fontSize)}px "${project.headline.fontFamily}", Inter, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      const topMaxW = tb.w - Math.round(W * 0.28);
      octx.fillStyle = 'rgba(0,0,0,0.42)';
      octx.fillText(project.topBar.text, tb.x + tb.w / 2 + 1.5, tb.y + tb.h / 2 + 1.5, topMaxW);
      octx.fillStyle = project.topBar.textColor;
      octx.fillText(project.topBar.text, tb.x + tb.w / 2, tb.y + tb.h / 2, topMaxW);
      octx.restore();
    }

    // Channel Logo
    if (boxes.logo) {
      const lb = boxes.logo;
      octx.save();
      octx.fillStyle = 'rgba(0,0,0,0.32)';
      drawRoundedRect(octx, lb.x + 2, lb.y + 3, lb.w, lb.h, 8);
      octx.fill();
      octx.fillStyle = project.channel.logoBg;
      drawRoundedRect(octx, lb.x, lb.y, lb.w, lb.h, 8);
      octx.fill();

      if (sources.logoImage && sources.logoImage.naturalWidth > 0) {
        drawRoundedRect(octx, lb.x, lb.y, lb.w, lb.h, 8);
        octx.clip();
        const pad = 4;
        const availW = Math.max(1, lb.w - pad * 2);
        const availH = Math.max(1, lb.h - pad * 2);
        const scale = Math.min(availW / sources.logoImage.naturalWidth, availH / sources.logoImage.naturalHeight);
        const dw = sources.logoImage.naturalWidth * scale;
        const dh = sources.logoImage.naturalHeight * scale;
        octx.drawImage(
          sources.logoImage,
          lb.x + (lb.w - dw) / 2,
          lb.y + (lb.h - dh) / 2,
          dw,
          dh
        );
      } else {
        octx.fillStyle = '#ffffff';
        octx.font = `900 ${Math.round(lb.w * 0.34)}px Inter, sans-serif`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText('LOGO', lb.x + lb.w / 2, lb.y + lb.h / 2);
      }
      octx.restore();
      octx.save();
      octx.strokeStyle = 'rgba(255,255,255,0.34)';
      octx.lineWidth = 2;
      drawRoundedRect(octx, lb.x, lb.y, lb.w, lb.h, 8);
      octx.stroke();
      octx.restore();
    }

    // Live Badge Base + Location/Clock sub-pill
    if (boxes.liveBadge && project.channel.badgeText.trim()) {
      const lv = boxes.liveBadge;
      octx.save();
      octx.fillStyle = project.channel.badgeBg;
      drawRoundedRect(octx, lv.x, lv.y, lv.w, lv.h, 6);
      octx.fill();
      octx.fillStyle = '#ffffff';
      octx.font = '800 13px Inter, sans-serif';
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      octx.fillText(project.channel.badgeText.toUpperCase(), lv.x + 24, lv.y + lv.h / 2);

      if (project.channel.showClock || project.channel.location.trim()) {
        const meta = [
          project.channel.location.trim().toUpperCase(),
          project.channel.showClock ? clockStr : '',
        ]
          .filter(Boolean)
          .join(' • ');
        if (meta) {
          octx.font = '700 11.5px Inter, sans-serif';
          const mw = octx.measureText(meta).width + 16;
          const mx = project.channel.logoPosition === 'top-left' ? W - framePad - mw - 12 : lv.x;
          const my = lv.y + lv.h + 14;
          octx.fillStyle = 'rgba(15, 23, 42, 0.82)';
          drawRoundedRect(octx, mx, my, mw, 22, 5);
          octx.fill();
          octx.fillStyle = '#f1f5f9';
          octx.fillText(meta, mx + 8, my + 11);
        }
      }
      octx.restore();
    }

    // 6. L-Band Sidebar
    if (boxes.lBand) {
      const lb = boxes.lBand;
      octx.save();
      octx.fillStyle = project.lBand.bgColor;
      octx.fillRect(lb.x, lb.y, lb.w, lb.h);
      octx.fillStyle = project.lBand.accentColor;
      octx.fillRect(lb.x, lb.y, lb.w, 38);
      octx.fillStyle = '#ffffff';
      octx.font = '800 15px Inter, sans-serif';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(project.lBand.title, lb.x + lb.w / 2, lb.y + 19);

      let iy = lb.y + 52;
      octx.font = `700 15px "${project.headline.fontFamily}", Inter, sans-serif`;
      octx.textAlign = 'left';
      octx.textBaseline = 'top';
      for (const item of project.lBand.items.slice(0, 5)) {
        if (!item.trim()) continue;
        const lines = wrapTextLines(octx, item, lb.w - 24, 2);
        octx.fillStyle = 'rgba(255,255,255,0.08)';
        drawRoundedRect(octx, lb.x + 8, iy, lb.w - 16, lines.length * 22 + 12, 6);
        octx.fill();
        octx.fillStyle = project.lBand.textColor;
        lines.forEach((ln, idx) => octx.fillText(ln, lb.x + 14, iy + 6 + idx * 22));
        iy += lines.length * 22 + 20;
      }
      octx.restore();
    }

    // 7. Lower-Third Breaking Headline Bar Base
    if (boxes.lowerHeadline) {
      const lh = boxes.lowerHeadline;
      octx.save();
      octx.fillStyle = 'rgba(0,0,0,0.32)';
      drawRoundedRect(octx, lh.x + 2, lh.y + 3, lh.w, lh.h, 8);
      octx.fill();
      octx.fillStyle = project.headline.bannerBg;
      drawRoundedRect(octx, lh.x, lh.y, lh.w, lh.h, 8);
      octx.fill();

      octx.save();
      drawRoundedRect(octx, lh.x, lh.y, lh.w, lh.h, 8);
      octx.clip();

      const barSheen = octx.createLinearGradient(lh.x, lh.y, lh.x, lh.y + lh.h);
      barSheen.addColorStop(0, 'rgba(255,255,255,0.12)');
      barSheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      barSheen.addColorStop(1, 'rgba(0,0,0,0.18)');
      octx.fillStyle = barSheen;
      octx.fillRect(lh.x, lh.y, lh.w, lh.h);

      const tagW = Math.round(Math.min(W * 0.21, 200));
      const slant = Math.round(lh.h * 0.22);
      octx.fillStyle = project.headline.badgeBg;
      octx.beginPath();
      octx.moveTo(lh.x, lh.y);
      octx.lineTo(lh.x + tagW + slant, lh.y);
      octx.lineTo(lh.x + tagW, lh.y + lh.h);
      octx.lineTo(lh.x, lh.y + lh.h);
      octx.closePath();
      octx.fill();

      octx.strokeStyle = '#facc15';
      octx.lineWidth = 3;
      octx.beginPath();
      octx.moveTo(lh.x + tagW + slant, lh.y);
      octx.lineTo(lh.x + tagW, lh.y + lh.h);
      octx.stroke();

      octx.fillStyle = project.headline.badgeTextColor;
      octx.font = `900 ${Math.round(lh.h * 0.28)}px Inter, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      const badgeWords = wrapTextLines(octx, project.headline.badgeLabel || 'BREAKING NEWS', tagW - 14, 2);
      badgeWords.forEach((wLine, idx) => {
        const offset = badgeWords.length === 1 ? 0 : idx === 0 ? -lh.h * 0.17 : lh.h * 0.17;
        octx.fillText(wLine, lh.x + tagW / 2, lh.y + lh.h / 2 + offset);
      });

      const headFont = Math.round(lh.h * 0.37 * project.headline.fontSize);
      octx.font = `800 ${headFont}px "${project.headline.fontFamily}", Inter, sans-serif`;
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      const hLines = wrapTextLines(octx, project.headline.title, lh.w - tagW - slant - 24, isPortrait ? 2 : 1);
      octx.fillStyle = 'rgba(0,0,0,0.36)';
      hLines.forEach((ln, idx) => {
        const offset = hLines.length === 1 ? 0 : idx === 0 ? -headFont * 0.58 : headFont * 0.58;
        octx.fillText(ln, lh.x + tagW + slant + 11.5, lh.y + lh.h / 2 + offset + 1.5);
      });
      octx.fillStyle = project.headline.textColor;
      hLines.forEach((ln, idx) => {
        const offset = hLines.length === 1 ? 0 : idx === 0 ? -headFont * 0.58 : headFont * 0.58;
        octx.fillText(ln, lh.x + tagW + slant + 10, lh.y + lh.h / 2 + offset);
      });
      octx.restore();
      octx.restore();
    }

    // 9. Decorative Frame & Custom PNG Overlay
    drawDecorativeFrame(octx, W, H, project.frameStyle);
    const frameOk =
      sources.frameImage &&
      (sources.frameImage instanceof HTMLImageElement
        ? sources.frameImage.naturalWidth > 0
        : sources.frameImage.width > 0);
    if (!project.customZones && frameOk && sources.frameImage) {
      octx.drawImage(sources.frameImage, 0, 0, W, H);
    }

    // 10. Watermark / Stamp & Custom Sticker Image
    if (project.watermark.badge || project.watermark.customText || sources.stickerImage) {
      const wy = (boxes.topBar ? boxes.topBar.y + boxes.topBar.h : framePad) + 12;
      octx.save();
      octx.globalAlpha = project.watermark.opacity;
      if (project.watermark.badge) {
        octx.font = '800 16px Inter, sans-serif';
        const bw = octx.measureText(project.watermark.badge).width + 20;
        octx.fillStyle = '#facc15';
        drawRoundedRect(octx, framePad + 16, wy, bw, 28, 6);
        octx.fill();
        octx.fillStyle = '#111827';
        octx.textAlign = 'left';
        octx.textBaseline = 'middle';
        octx.fillText(project.watermark.badge, framePad + 26, wy + 14);
      }
      if (project.watermark.customText) {
        octx.font = '700 16px Inter, sans-serif';
        octx.fillStyle = 'rgba(255,255,255,0.85)';
        octx.textAlign = 'right';
        octx.textBaseline = 'top';
        octx.fillText(project.watermark.customText, W - framePad - 16, wy);
      }
      if (sources.stickerImage && sources.stickerImage.naturalWidth > 0) {
        const sw = Math.round(W * (project.watermark.imageScale / 100));
        const sh = Math.round(
          sw * (sources.stickerImage.naturalHeight / Math.max(1, sources.stickerImage.naturalWidth))
        );
        const sx = (project.watermark.imageX / 100) * W - sw / 2;
        const sy = (project.watermark.imageY / 100) * H - sh / 2;
        octx.drawImage(sources.stickerImage, sx, sy, sw, sh);
      }
      octx.restore();
    }

    // 11. Floating Text Layers
    for (const layer of project.textLayers) {
      octx.save();
      const scaledSize = Math.round(layer.fontSize * (Math.min(W, H) / 720));
      const weight = layer.bold ? '800' : '500';
      const slant = layer.italic ? 'italic ' : '';
      octx.font = `${slant}${weight} ${scaledSize}px "${layer.fontFamily}", Inter, sans-serif`;
      octx.textAlign = layer.align;
      octx.textBaseline = 'middle';

      const lx = (layer.x / 100) * W;
      const ly = (layer.y / 100) * H;
      const textLines = layer.text.split(/\r?\n/).filter((ln, idx, arr) => ln.length > 0 || arr.length === 1);
      const lineH = scaledSize * 1.28;
      const maxW = textLines.reduce((acc, ln) => Math.max(acc, octx.measureText(ln).width), 0);
      const totalH = textLines.length * lineH;

      if (layer.bgColor && layer.bgColor !== 'transparent') {
        const boxX =
          layer.align === 'center'
            ? lx - maxW / 2 - 12
            : layer.align === 'right'
              ? lx - maxW - 12
              : lx - 12;
        octx.fillStyle = layer.bgColor;
        drawRoundedRect(octx, boxX, ly - totalH / 2 - 4, maxW + 24, totalH + 8, 7);
        octx.fill();
      }

      const firstY = ly - ((textLines.length - 1) * lineH) / 2;
      octx.fillStyle = 'rgba(0,0,0,0.55)';
      textLines.forEach((ln, idx) => {
        octx.fillText(ln, lx + 2, firstY + idx * lineH + 2);
      });
      octx.fillStyle = layer.color;
      textLines.forEach((ln, idx) => {
        octx.fillText(ln, lx, firstY + idx * lineH);
      });
      octx.restore();
    }

    // Info Widget (Weather / Score / Market Pill)
    if (boxes.infoWidget && project.infoWidget?.enabled) {
      const iw = boxes.infoWidget;
      octx.save();
      octx.fillStyle = project.infoWidget.bgColor;
      drawRoundedRect(octx, iw.x, iw.y, iw.w, iw.h, 7);
      octx.fill();

      const leftW = Math.round(iw.w * 0.48);
      octx.fillStyle = project.headline.badgeBg;
      drawRoundedRect(octx, iw.x, iw.y, leftW, iw.h, 7);
      octx.fill();

      octx.fillStyle = '#ffffff';
      octx.font = '800 13px Inter, sans-serif';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(project.infoWidget.label.slice(0, 10), iw.x + leftW / 2, iw.y + iw.h / 2);

      octx.fillStyle = '#facc15';
      octx.font = '800 13px Inter, sans-serif';
      octx.fillText(
        project.infoWidget.value.slice(0, 10),
        iw.x + leftW + (iw.w - leftW) / 2,
        iw.y + iw.h / 2
      );
      octx.restore();
    }

    // 11b. Admin Custom Template Stickers & Extra Text Elements
    if (project.customZones?.customStickers?.length) {
      for (const st of project.customZones.customStickers) {
        const img = sources.templateStickerImages?.[st.id];
        if (!img || !img.naturalWidth) continue;
        const r = {
          x: Math.round((st.box.x / 100) * W),
          y: Math.round((st.box.y / 100) * H),
          w: Math.max(8, Math.round((st.box.w / 100) * W)),
          h: Math.max(8, Math.round((st.box.h / 100) * H)),
        };
        const scale = Math.min(r.w / img.naturalWidth, r.h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        octx.drawImage(img, r.x + (r.w - dw) / 2, r.y + (r.h - dh) / 2, dw, dh);
      }
    }

    if (project.customZones?.customTexts?.length) {
      for (const ct of project.customZones.customTexts) {
        const r = {
          x: Math.round((ct.box.x / 100) * W),
          y: Math.round((ct.box.y / 100) * H),
          w: Math.max(24, Math.round((ct.box.w / 100) * W)),
          h: Math.max(14, Math.round((ct.box.h / 100) * H)),
        };
        octx.save();
        if (ct.bgColor && ct.bgColor !== 'transparent') {
          octx.fillStyle = ct.bgColor;
          drawRoundedRect(octx, r.x, r.y, r.w, r.h, 6);
          octx.fill();
        }
        const fSize = Math.max(11, Math.round(r.h * 0.56));
        octx.font = `${ct.bold === false ? '600' : '800'} ${fSize}px Inter, "Noto Sans Devanagari", sans-serif`;
        octx.fillStyle = ct.color || '#ffffff';
        octx.textBaseline = 'middle';
        const align = ct.align || 'center';
        octx.textAlign = align;
        const tx = align === 'left' ? r.x + 8 : align === 'right' ? r.x + r.w - 8 : r.x + r.w / 2;
        octx.fillText(ct.text, tx, r.y + r.h / 2, Math.max(10, r.w - 14));
        octx.restore();
      }
    }
  }

  // Blit cached static overlay in ONE fast drawImage
  if (overlayCacheCanvas) {
    ctx.drawImage(overlayCacheCanvas, 0, 0);
  }

  // Animated Micro-Effects Drawn Per Frame (Shimmer Sweep, Blinking Dot, Badge Pulse, Urgent Glow)
  if (boxes.topBar && project.effects?.breakingSweep) {
    const tb = boxes.topBar;
    const sweepPhase = (timeSec * 0.45) % 1.4;
    const sx = tb.x + sweepPhase * tb.w - tb.w * 0.2;
    const sweepGrad = ctx.createLinearGradient(sx, tb.y, sx + tb.w * 0.2, tb.y);
    sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sweepGrad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
    ctx.restore();
  }

  if (boxes.liveBadge && project.channel.badgeText.trim() && project.channel.showLiveDot) {
    const lv = boxes.liveBadge;
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 4));
    ctx.fillStyle = `rgba(239,68,68,${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(lv.x + 14, lv.y + lv.h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (boxes.lowerHeadline && project.effects?.pulseBadge) {
    const lh = boxes.lowerHeadline;
    const tagW = Math.round(Math.min(W * 0.21, 200));
    const slant = Math.round(lh.h * 0.22);
    const pAlpha = 0.08 + 0.16 * Math.abs(Math.sin(timeSec * 3.5));
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${pAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(lh.x, lh.y);
    ctx.lineTo(lh.x + tagW + slant, lh.y);
    ctx.lineTo(lh.x + tagW, lh.y + lh.h);
    ctx.lineTo(lh.x, lh.y + lh.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 8. Scrolling Bottom Ticker (Offscreen Strip Blit — eliminates per-frame glyph shaping)
  if (boxes.ticker) {
    const tb = boxes.ticker;
    const labelTxt = project.ticker.labelText.trim().toUpperCase();
    const tickFont = Math.round(tb.h * 0.46);
    const sep = `   ${project.ticker.separator || '●'}   `;
    const phrase = `${project.ticker.text.trim() || 'LIVE NEWS UPDATES'}${sep}`;

    const stripKey = `${Math.round(tb.h)}|${project.ticker.bgColor}|${project.ticker.textColor}|${project.headline.fontFamily}|${phrase}`;
    if (!tickerStripCanvas) {
      tickerStripCanvas = document.createElement('canvas');
      tickerStripCtx = tickerStripCanvas.getContext('2d');
    }
    if (tickerStripKey !== stripKey && tickerStripCtx) {
      tickerStripKey = stripKey;
      tickerStripCtx.font = `700 ${tickFont}px "${project.headline.fontFamily}", Inter, sans-serif`;
      tickerStripPhraseW = Math.max(200, Math.ceil(measureCached(tickerStripCtx, phrase)));
      const sw = tickerStripPhraseW;
      const sh = Math.max(1, Math.round(tb.h));
      tickerStripCanvas.width = sw;
      tickerStripCanvas.height = sh;
      tickerStripCtx.clearRect(0, 0, sw, sh);
      tickerStripCtx.font = `700 ${tickFont}px "${project.headline.fontFamily}", Inter, sans-serif`;
      tickerStripCtx.fillStyle = project.ticker.textColor;
      tickerStripCtx.textAlign = 'left';
      tickerStripCtx.textBaseline = 'middle';
      tickerStripCtx.fillText(phrase, 0, sh / 2);
    }

    ctx.save();
    ctx.fillStyle = project.ticker.bgColor;
    ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(tb.x, tb.y, tb.w, 1.5);

    let labelW = 0;
    if (labelTxt) {
      ctx.font = `900 ${Math.round(tickFont * 0.9)}px Inter, sans-serif`;
      labelW = measureCached(ctx, labelTxt) + 24;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(tb.x + labelW, tb.y, tb.w - labelW, tb.h);
    ctx.clip();

    const offset = (timeSec * project.ticker.speed) % tickerStripPhraseW;
    let drawX = tb.x + labelW - offset;
    while (drawX < tb.x + tb.w) {
      ctx.drawImage(tickerStripCanvas, drawX, tb.y);
      drawX += tickerStripPhraseW;
    }
    ctx.restore();

    if (labelTxt) {
      ctx.fillStyle = project.ticker.labelBg;
      ctx.fillRect(tb.x, tb.y, labelW, tb.h);
      ctx.fillStyle = project.ticker.labelTextColor;
      ctx.font = `900 ${Math.round(tickFont * 0.9)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelTxt, tb.x + labelW / 2, tb.y + tb.h / 2);
    }
    ctx.restore();
  }

  if (project.effects?.urgentGlow) {
    const alpha = 0.22 + 0.28 * Math.abs(Math.sin(timeSec * 3.8));
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.round(Math.min(W, H) * 0.018);
    ctx.strokeRect(0, 0, W, H);
    ctx.restore();
  }

  // 12. Multi-template transition flash + Custom Intro / Outro Cards
  if (sceneFadeAlpha > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(17, 19, 24, ${(sceneFadeAlpha * 0.65).toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  const totalCycleForCards =
    options?.totalDurationSec ??
    (seqList
      ? introDur + seqList.reduce((s, it) => s + Math.max(2, it.durationSec || 5), 0) + outroDur
      : null);
  const effectiveCycleTime =
    totalCycleForCards && seqList ? timeSec % totalCycleForCards : timeSec;

  const isIntroNow =
    options?.forcePhase === 'intro' ||
    (options?.forcePhase !== 'outro' && introDur > 0 && effectiveCycleTime < introDur);

  const isOutroNow =
    options?.forcePhase === 'outro' ||
    (options?.forcePhase !== 'intro' &&
      outroDur > 0 &&
      totalCycleForCards !== null &&
      effectiveCycleTime >= Math.max(introDur, totalCycleForCards - outroDur));

  if (isIntroNow) {
    const prog = options?.forcePhase === 'intro' ? 0.5 : Math.min(1, effectiveCycleTime / Math.max(0.5, introDur));
    drawBroadcastEndCard(
      ctx,
      W,
      H,
      io?.introTitle || project.headline.badgeLabel || 'BREAKING NEWS',
      io?.introSubtitle || 'LIVE EXCLUSIVE REPORT',
      project.channel.name,
      project.headline.badgeBg,
      sources.logoImage,
      sources.introImage,
      sources.introVideo,
      prog,
      timeSec,
      false
    );
  } else if (isOutroNow) {
    const outroStart = totalCycleForCards ? Math.max(0, totalCycleForCards - outroDur) : 0;
    const prog = options?.forcePhase === 'outro' ? 0.5 : Math.min(1, (effectiveCycleTime - outroStart) / Math.max(0.5, outroDur));
    drawBroadcastEndCard(
      ctx,
      W,
      H,
      io?.outroTitle || 'THANKS FOR WATCHING',
      io?.outroSubtitle || 'LIKE • SHARE • SUBSCRIBE',
      project.channel.name,
      project.headline.badgeBg,
      sources.logoImage,
      sources.outroImage,
      sources.outroVideo,
      prog,
      timeSec,
      true
    );
  }

  // 13. Interactive Selection Outline (Preview ONLY, omitted during export/snapshot)
  if (selectedTarget) {
    let highlight: RectBox | null = null;
    switch (selectedTarget.kind) {
      case 'top-bar':
        highlight = boxes.topBar;
        break;
      case 'logo':
        highlight = boxes.logo;
        break;
      case 'live-badge':
        highlight = boxes.liveBadge;
        break;
      case 'info-widget':
        highlight = boxes.infoWidget;
        break;
      case 'main-media':
        highlight = boxes.mainMedia;
        break;
      case 'pip-media':
        highlight = boxes.pipMedia;
        break;
      case 'story-panel':
        highlight = boxes.storyPanel;
        break;
      case 'dual-captions':
        highlight = boxes.dualCaptions;
        break;
      case 'lower-headline':
        highlight = boxes.lowerHeadline;
        break;
      case 'ticker':
        highlight = boxes.ticker;
        break;
      case 'lband':
        highlight = boxes.lBand;
        break;
      case 'sticker-image': {
        const sw = Math.round(W * (project.watermark.imageScale / 100));
        const sx = (project.watermark.imageX / 100) * W - sw / 2;
        const sy = (project.watermark.imageY / 100) * H - sw / 2;
        highlight = { x: sx, y: sy, w: sw, h: sw };
        break;
      }
      case 'text-layer': {
        const l = project.textLayers.find((x) => x.id === selectedTarget.id);
        if (l) {
          const lx = (l.x / 100) * W;
          const ly = (l.y / 100) * H;
          const w = Math.max(160, l.text.length * l.fontSize * 0.55);
          const h = l.fontSize * 1.5;
          highlight = { x: lx - w / 2, y: ly - h / 2, w, h };
        }
        break;
      }
    }

    if (highlight) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(highlight.x + 2, highlight.y + 2, highlight.w - 4, highlight.h - 4);
      ctx.restore();
    }
  }

  // 13. Broadcast Safe Guides (Preview ONLY)
  if (showSafeGuides) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();
    ctx.restore();
  }
}
