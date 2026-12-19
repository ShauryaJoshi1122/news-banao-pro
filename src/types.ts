import type { SceneKey } from './templates/stockScenes';

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5';

export type ResolutionPreset = '1280x720' | '1920x1080' | '720x1280' | '1080x1080';

export type LayoutVariant =
  | 'standard'
  | 'pip-chroma'
  | 'story-full'
  | 'split-50'
  | 'dual-box'
  | 'reporter-split'
  | 'right-story'
  | 'right-story-pip';

export type TemplateId =
  | 'breaking-red'
  | 'prime-navy'
  | 'lband-flash'
  | 'reels-pulse'
  | 'express-24x7'
  | 'festival-baisakhi'
  | 'sports-live'
  | 'stock-market';

export type MediaFitMode = 'cover' | 'blur-bg' | 'contain';

export type PipPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'split-left' | 'custom';

export type BgmType = 'none' | 'builtin-breaking' | 'builtin-studio' | 'custom';

export type AppScreen =
  | 'home'
  | 'projects'
  | 'favourites'
  | 'frames'
  | 'theme-detail'
  | 'editor'
  | 'render';

export type EditorTool = 'bgm' | 'voice' | 'logo' | 'scroll' | 'lband' | 'sticker' | 'frame';

export interface PercentBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TemplateCustomText {
  id: string;
  text: string;
  box: PercentBox;
  color: string;
  bgColor: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface TemplateCustomSticker {
  id: string;
  label: string;
  imageUrl: string;
  box: PercentBox;
}

export interface CustomZoneLayout {
  detectionMethod: 'auto-alpha' | 'auto-green' | 'auto-dark' | 'auto-fallback' | 'manual';
  verified: boolean;
  chromaGreenCutout?: boolean;
  mainMedia?: PercentBox | null;
  pipMedia?: PercentBox | null;
  topBar?: PercentBox | null;
  lowerHeadline?: PercentBox | null;
  ticker?: PercentBox | null;
  logo?: PercentBox | null;
  liveBadge?: PercentBox | null;
  infoWidget?: PercentBox | null;
  storyPanel?: PercentBox | null;
  customTexts?: TemplateCustomText[];
  customStickers?: TemplateCustomSticker[];
}

export type EditableTarget =
  | { kind: 'top-bar' }
  | { kind: 'logo' }
  | { kind: 'live-badge' }
  | { kind: 'info-widget' }
  | { kind: 'main-media' }
  | { kind: 'pip-media' }
  | { kind: 'story-panel' }
  | { kind: 'dual-captions' }
  | { kind: 'lower-headline' }
  | { kind: 'ticker' }
  | { kind: 'lband' }
  | { kind: 'sticker-image' }
  | { kind: 'text-layer'; id: string };

export interface ChromaKeyConfig {
  enabled: boolean;
  color: string;
  similarity: number;
  smoothness: number;
}

export interface TextLayer {
  id: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bgColor: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  x: number;
  y: number;
}

export interface IntroOutroConfig {
  introEnabled: boolean;
  introDurationSec: number;
  introTitle: string;
  introSubtitle: string;
  introMediaUrl: string | null;
  introMediaType: 'card' | 'image' | 'video';
  outroEnabled: boolean;
  outroDurationSec: number;
  outroTitle: string;
  outroSubtitle: string;
  outroMediaUrl: string | null;
  outroMediaType: 'card' | 'image' | 'video';
}

export interface TemplateSequenceItem {
  id: string;
  title: string;
  durationSec: number;
  layoutVariant: LayoutVariant;
  frameStyle: NewsProjectState['frameStyle'];
  topText: string;
  headlineBadge: string;
  headlineTitle: string;
  storyBody: string;
  accentColor: string;
  bannerBg: string;
  bannerTextColor: string;
  sceneMediaUrl: string | null;
}

export interface NewsProjectState {
  id: string;
  name: string;
  category: string;
  themeId: string;
  templateId: TemplateId;
  layoutVariant: LayoutVariant;
  aspectRatio: AspectRatio;
  resolution: ResolutionPreset;
  updatedAt: number;

  channel: {
    name: string;
    tagline: string;
    location: string;
    showClock: boolean;
    badgeText: string;
    badgeBg: string;
    showLiveDot: boolean;
    logoUrl: string | null;
    logoBg: string;
    logoPosition: 'top-left' | 'top-right';
  };

  topBar: {
    enabled: boolean;
    text: string;
    bgColor: string;
    textColor: string;
    fontSize: number; // multiplier 0.7..1.4
  };

  headline: {
    enabled: boolean;
    badgeLabel: string;
    badgeTextColor: string;
    title: string;
    subtitle: string;
    storyBody: string;
    storyBgTop: string;
    storyBgBottom: string;
    storyTextColor: string;
    storyFontSize: number; // multiplier 0.7..1.5
    storyAlign: 'left' | 'center' | 'right';
    leftCaption: string;
    rightCaption: string;
    captionBg: string;
    captionTextColor: string;
    fontSize: number;
    fontFamily: string;
    badgeBg: string;
    bannerBg: string;
    textColor: string;
  };

  ticker: {
    enabled: boolean;
    text: string;
    speed: number;
    separator: string;
    bgColor: string;
    textColor: string;
    labelText: string;
    labelBg: string;
    labelTextColor: string;
  };

  lBand: {
    enabled: boolean;
    side: 'left' | 'right';
    title: string;
    items: string[];
    bgColor: string;
    accentColor: string;
    textColor: string;
  };

  watermark: {
    badge: string;
    customText: string;
    opacity: number;
    imageUrl: string | null;
    imageX: number;
    imageY: number;
    imageScale: number;
  };

  frameOverlayUrl: string | null;
  customZones?: CustomZoneLayout | null;
  frameStyle:
    | 'none'
    | 'gold-festive'
    | 'news-red'
    | 'studio-border'
    | 'prime-gold'
    | 'express-yellow'
    | 'tricolor-republic';

  videoFilter: {
    preset: 'none' | 'crisp' | 'warm' | 'urgent' | 'bw';
    brightness: number; // 60..140 (%)
    contrast: number; // 70..150 (%)
    saturate: number; // 0..180 (%)
  };

  infoWidget: {
    enabled: boolean;
    label: string;
    value: string;
    bgColor: string;
  };

  effects: {
    breakingSweep: boolean;
    urgentGlow: boolean;
    pulseBadge: boolean;
    breakingIntro: boolean;
  };

  textLayers: TextLayer[];

  mainMedia: {
    type: 'demo' | 'image' | 'video' | 'slideshow';
    url: string | null;
    slideshowUrls: string[];
    slideDurationSec: number;
    name: string;
    fitMode: MediaFitMode;
    volume: number;
    muted: boolean;
    playbackRate: number;
    useStudioBackdrop: boolean;
    kenBurns: 'none' | 'zoom-in' | 'zoom-out' | 'pan';
  };

  pipMedia: {
    enabled: boolean;
    type: 'image' | 'video' | 'camera';
    url: string | null;
    name: string;
    position: PipPosition;
    x: number;
    y: number;
    scale: number;
    rounded: boolean;
    borderColor: string;
    volume: number;
    muted: boolean;
    chromaKey: ChromaKeyConfig;
  };

  audio: {
    bgmType: BgmType;
    bgmUrl: string | null;
    bgmName: string;
    bgmVolume: number;
    voiceOverUrl: string | null;
    voiceOverName?: string;
    voiceOverVolume: number;
    ttsScript: string;
    ttsLang: string;
    ttsRate: number;
    ttsPitch: number;
  };

  introOutro?: IntroOutroConfig;
  templateSequence?: TemplateSequenceItem[];
  sequenceEnabled?: boolean;
}

export interface NewsCategory {
  id: string;
  label: string;
  themeId: string;
}

export interface ThemeVariantItem {
  id: string;
  themeId: string;
  title: string;
  subtitle: string;
  category: string;
  aspectRatio: AspectRatio;
  layoutVariant: LayoutVariant;
  accentColor: string;
  bannerBg: string;
  bannerTextColor?: string;
  tickerBg?: string;
  tickerText?: string;
  badgeLabel?: string;
  watermarkBadge?: string;
  topHeadline: string;
  bottomHeadline: string;
  storyBody?: string;
  leftCaption?: string;
  rightCaption?: string;
  frameStyle?: NewsProjectState['frameStyle'];
  frameOverlayUrl?: string | null;
  customZones?: CustomZoneLayout | null;
  sceneKey?: SceneKey;
  pipSceneKey?: SceneKey;
  infoWidget?: { enabled: boolean; label: string; value: string; bgColor: string };
  lBand?: { enabled: boolean; side: 'left' | 'right'; title: string; items: string[] };
  previewBg: string;
  autoGenerated?: boolean;
  trendLanguage?: string;
  trendSource?: string;
  expiresAt?: string;
}

export interface CustomFrameItem {
  id: string;
  name: string;
  url: string;
  customZones?: CustomZoneLayout | null;
  createdAt: number;
}
