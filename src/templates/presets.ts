import {
  AspectRatio,
  NewsCategory,
  NewsProjectState,
  ResolutionPreset,
  ThemeVariantItem,
} from '../types';
import { STOCK_SCENES } from './stockScenes';

export const RESOLUTION_MAP: Record<
  ResolutionPreset,
  { width: number; height: number; aspectRatio: AspectRatio; label: string }
> = {
  '1280x720': { width: 1280, height: 720, aspectRatio: '16:9', label: 'HD 1280x720' },
  '1920x1080': { width: 1920, height: 1080, aspectRatio: '16:9', label: 'Full HD 1920x1080' },
  '720x1280': { width: 720, height: 1280, aspectRatio: '9:16', label: 'Shorts 720x1280' },
  '1080x1080': { width: 1080, height: 1080, aspectRatio: '1:1', label: 'Square 1080x1080' },
};

export const NEWS_CATEGORIES: NewsCategory[] = [
  { id: 'news', label: 'NEWS', themeId: 'theme-41' },
  { id: 'festivals', label: 'Festivals', themeId: 'theme-festivals' },
  { id: 'shorts', label: 'All Shorts Templates', themeId: 'theme-53' },
  { id: 'sports', label: 'Sports', themeId: 'theme-74' },
  { id: 'thumbnail', label: 'Thumbnail', themeId: 'theme-88' },
  { id: 'election', label: 'Election', themeId: 'theme-74' },
  { id: 'weather', label: 'Mausam (Weather)', themeId: 'theme-74' },
  { id: 'astrology', label: 'Astrology', themeId: 'theme-devotional' },
  { id: 'business', label: 'Business & Market', themeId: 'theme-53' },
  { id: 'crime', label: 'Crime Report', themeId: 'theme-74' },
  { id: 'education', label: 'Education & Jobs', themeId: 'theme-74' },
  { id: 'tech', label: 'Tech & Auto', themeId: 'theme-62' },
  { id: 'viral', label: 'Viral Reels', themeId: 'theme-53' },
  { id: 'devotional', label: 'Devotional', themeId: 'theme-devotional' },
];

export const THEME_COLLECTIONS: { id: string; title: string; badge: string }[] = [
  { id: 'theme-53', title: 'Theme 53', badge: 'Shorts & Vertical' },
  { id: 'theme-41', title: 'Theme-41', badge: 'News Broadcast Desk' },
  { id: 'theme-62', title: 'Theme 62 — Prime & Debate', badge: 'Studio & Debates' },
  { id: 'theme-74', title: 'Theme 74 — Live Desk', badge: 'Sports, Election, Weather' },
  { id: 'theme-88', title: 'Theme 88 — Thumbnails & Social', badge: 'Thumbnails & Social' },
  { id: 'theme-festivals', title: 'Festivals & Patriotic Frames', badge: 'Special Occasions' },
  { id: 'theme-devotional', title: 'Astrology & Devotional', badge: 'Rashifal & Bhakti' },
];

export const THEME_VARIANTS: ThemeVariantItem[] = [];

export const STOCK_NEWS_LINES = [
  'BREAKING NEWS: बड़ा फैसला, आम जनता को मिली बड़ी राहत',
  'LIVE REPORT: शहर में सुरक्षा के कड़े इंतज़ाम, पुलिस बल तैनात',
  'WEATHER ALERT: अगले 24 घंटों में हल्की से मध्यम बारिश की संभावना',
  'BIG UPDATE: Official briefing begins shortly — stay tuned',
  'EXCLUSIVE: Ground report from the main city junction',
  'SPORTS FLASH: Thrilling final match ends in dramatic finish',
];

export const WATERMARK_BADGES = [
  '',
  'BREAKING',
  'EXCLUSIVE',
  'GROUND REPORT',
  'VIRAL VIDEO',
  'FACT CHECK',
  'LIVE 24x7',
];

export const COLOR_THEMES = [
  {
    id: 'classic-red',
    name: 'Breaking Red',
    accent: '#c81e1e',
    bannerBg: '#141414',
    tickerBg: '#18181b',
    tickerText: '#ffffff',
    storyTop: '#c81e1e',
    storyBottom: '#881313',
  },
  {
    id: 'prime-navy',
    name: 'Prime Navy',
    accent: '#d97706',
    bannerBg: '#0a1633',
    tickerBg: '#0f172a',
    tickerText: '#f8fafc',
    storyTop: '#1e3a8a',
    storyBottom: '#0f172a',
  },
  {
    id: 'express-yellow',
    name: '24x7 Yellow',
    accent: '#dc2626',
    bannerBg: '#facc15',
    tickerBg: '#09090b',
    tickerText: '#facc15',
    storyTop: '#b91c1c',
    storyBottom: '#7f1d1d',
  },
  {
    id: 'digital-blue',
    name: 'Digital Sky',
    accent: '#0284c7',
    bannerBg: '#f8fafc',
    tickerBg: '#0f172a',
    tickerText: '#e2e8f0',
    storyTop: '#0369a1',
    storyBottom: '#0c4a6e',
  },
  {
    id: 'maroon-pro',
    name: 'Banno Maroon',
    accent: '#7e2d40',
    bannerBg: '#1f1b1c',
    tickerBg: '#7e2d40',
    tickerText: '#ffffff',
    storyTop: '#7e2d40',
    storyBottom: '#4c1724',
  },
];

export const CATEGORY_SAMPLE_HEADLINES: Record<string, { top: string; bottom: string }> = {
  Sports: {
    top: 'SPORTS DESK • LIVE MATCH REPORT',
    bottom: 'रोमांचक मुकाबले में शानदार जीत, फैंस में जश्न का माहौल',
  },
  Election: {
    top: 'ELECTION SPECIAL • GROUND ZERO',
    bottom: 'चुनावी रण में तेज हुई सियासी हलचल, बड़े ऐलान की तैयारी',
  },
  'Mausam (Weather)': {
    top: 'WEATHER ALERT • IMD UPDATE',
    bottom: 'अगले 48 घंटों में कई जिलों में तेज हवाओं और बारिश का अलर्ट',
  },
  Astrology: {
    top: 'DAILY HOROSCOPE • राशिफल',
    bottom: 'आज का विशेष राशिफल: जानें किन राशियों के लिए खुलेंगे भाग्य के द्वार',
  },
  'Business & Market': {
    top: 'MARKET PULSE • SENSEX & NIFTY',
    bottom: 'शेयर बाजार में जोरदार तेजी, आईटी और बैंकिंग सेक्टर में उछाल',
  },
  'Crime Report': {
    top: 'CRIME DESK • POLICE ACTION',
    bottom: 'विशेष जांच टीम की बड़ी कार्रवाई, पूरे मामले की जांच तेज',
  },
  'Education & Jobs': {
    top: 'EDUCATION & JOBS • ALERT',
    bottom: 'परीक्षा और नई सरकारी भर्ती को लेकर बड़ा अपडेट जारी',
  },
  'Tech & Auto': {
    top: 'TECH & AUTO • LAUNCH UPDATE',
    bottom: 'नए AI फीचर्स और दमदार बैटरी के साथ नया मॉडल लॉन्च',
  },
  'Viral Reels': {
    top: 'TRENDING NOW • VIRAL VIDEO',
    bottom: 'सोशल मीडिया पर तेजी से वायरल हो रहा यह खास वीडियो',
  },
  Devotional: {
    top: 'BHAKTI SPECIAL • LIVE DARSHAN',
    bottom: 'सुबह की पावन आरती और विशेष मंदिर दर्शन',
  },
};

function aspectToResolution(ratio: AspectRatio): ResolutionPreset {
  if (ratio === '9:16') return '720x1280';
  if (ratio === '1:1' || ratio === '4:5') return '1080x1080';
  return '1280x720';
}

const DEFAULT_BLANK_VARIANT: ThemeVariantItem = {
  id: 'blank-news-desk',
  themeId: 'theme-41',
  title: 'Live News Bulletin',
  subtitle: 'Clean Broadcast Desk',
  category: 'NEWS',
  aspectRatio: '16:9',
  layoutVariant: 'standard',
  accentColor: '#c81e1e',
  bannerBg: '#141414',
  frameStyle: 'news-red',
  topHeadline: 'LIVE • बड़ी खबर और ताज़ा अपडेट 24x7',
  bottomHeadline: 'ब्रेकिंग न्यूज़: मुख्य समाचार',
  previewBg: 'linear-gradient(135deg, #2b2d42, #12141d)',
};

export function createProjectFromVariant(variant?: ThemeVariantItem): NewsProjectState {
  const v = variant ?? THEME_VARIANTS[0] ?? DEFAULT_BLANK_VARIANT;
  const mainSceneUrl = v.sceneKey ? STOCK_SCENES[v.sceneKey] : null;
  const pipSceneUrl = v.pipSceneKey ? STOCK_SCENES[v.pipSceneKey] : null;

  return {
    id: `proj-${Date.now()}`,
    name: v.title,
    category: v.category,
    themeId: v.themeId,
    templateId: v.aspectRatio === '9:16' ? 'reels-pulse' : 'breaking-red',
    layoutVariant: v.layoutVariant,
    aspectRatio: v.aspectRatio,
    resolution: aspectToResolution(v.aspectRatio),
    updatedAt: Date.now(),
    channel: {
      name: 'SAMACHAR BANAO',
      tagline: 'LIVE 24x7',
      location: 'NEW DELHI',
      showClock: true,
      badgeText: 'LIVE',
      badgeBg: '#111827',
      showLiveDot: true,
      logoUrl: './brand-logo.jpg',
      logoBg: '#040a14',
      logoPosition: 'top-right',
    },
    topBar: {
      enabled: true,
      text: v.topHeadline,
      bgColor: v.accentColor,
      textColor: '#ffffff',
      fontSize: 1.0,
    },
    headline: {
      enabled: true,
      badgeLabel: v.badgeLabel ?? 'BREAKING NEWS',
      badgeTextColor: '#ffffff',
      title: v.bottomHeadline,
      subtitle: v.topHeadline,
      storyBody:
        v.storyBody ??
        'औद्योगिक क्षेत्र में काम कर रहे मजदूरों के लिए सरकार ने नई योजना की शुरुआत की है। इस योजना के तहत बेहतर सुरक्षा और सुविधाएं मिलेंगी।',
      storyBgTop: v.accentColor,
      storyBgBottom: '#7f1d1d',
      storyTextColor: '#ffffff',
      storyFontSize: 1.0,
      storyAlign: 'center',
      leftCaption: v.leftCaption ?? 'TYPE TEXT HERE',
      rightCaption: v.rightCaption ?? 'TYPE TEXT HERE',
      captionBg: v.accentColor,
      captionTextColor: '#ffffff',
      fontSize: 1.0,
      fontFamily: 'Noto Sans Devanagari',
      badgeBg: v.accentColor,
      bannerBg: v.bannerBg,
      textColor: v.bannerTextColor ?? '#ffffff',
    },
    ticker: {
      enabled: true,
      text: `${v.topHeadline} • ${v.bottomHeadline} • ताज़ा खबरों के लिए जुड़े रहें`,
      speed: 105,
      separator: '●',
      bgColor: v.tickerBg ?? (v.frameStyle === 'gold-festive' ? '#ea580c' : '#18181b'),
      textColor: v.tickerText ?? '#ffffff',
      labelText: v.badgeLabel ?? 'BREAKING',
      labelBg: v.accentColor,
      labelTextColor: '#ffffff',
    },
    lBand: {
      enabled: v.lBand?.enabled ?? false,
      side: v.lBand?.side ?? 'left',
      title: v.lBand?.title ?? 'KEY POINTS',
      items: v.lBand?.items ?? ['मुख्य खबर अपडेट', 'लाइव ग्राउंड रिपोर्ट', 'ताज़ा जानकारी'],
      bgColor: '#18181b',
      accentColor: v.accentColor,
      textColor: '#ffffff',
    },
    watermark: {
      badge: v.watermarkBadge ?? '',
      customText: '',
      opacity: 0.9,
      imageUrl: null,
      imageX: 84,
      imageY: 22,
      imageScale: 14,
    },
    frameOverlayUrl: v.frameOverlayUrl ?? null,
    customZones: v.customZones ?? null,
    frameStyle: v.frameStyle ?? 'none',
    videoFilter: {
      preset: 'none',
      brightness: 100,
      contrast: 100,
      saturate: 100,
    },
    infoWidget: v.infoWidget ?? {
      enabled: Boolean(v.customZones?.infoWidget),
      label: 'DELHI',
      value: '26°C ☀',
      bgColor: '#0f172a',
    },
    effects: {
      breakingSweep: true,
      urgentGlow: false,
      pulseBadge: true,
      breakingIntro: false,
    },
    textLayers: [],
    mainMedia: {
      type: mainSceneUrl ? 'image' : 'demo',
      url: mainSceneUrl,
      slideshowUrls: [],
      slideDurationSec: 4,
      name: mainSceneUrl ? `${v.title} (Template Scene)` : 'Tap canvas pencil to add Video/Photo',
      fitMode: 'cover',
      volume: 1,
      muted: false,
      playbackRate: 1,
      useStudioBackdrop: true,
      kenBurns: 'zoom-in',
    },
    pipMedia: {
      enabled:
        Boolean(v.customZones?.pipMedia) ||
        v.layoutVariant === 'pip-chroma' ||
        v.layoutVariant === 'split-50' ||
        v.layoutVariant === 'dual-box' ||
        v.layoutVariant === 'reporter-split' ||
        v.layoutVariant === 'right-story-pip',
      type: 'image',
      url: pipSceneUrl,
      name: pipSceneUrl ? 'Template Anchor Scene' : 'Reporter / Anchor Clip',
      position: 'bottom-left',
      x: 5,
      y: 55,
      scale: 25,
      rounded: false,
      borderColor: v.accentColor,
      volume: 1,
      muted: false,
      chromaKey: {
        enabled: false,
        color: '#00ff00',
        similarity: 38,
        smoothness: 14,
      },
    },
    audio: {
      bgmType: 'builtin-breaking',
      bgmUrl: null,
      bgmName: 'Breaking Pulse Bed',
      bgmVolume: 0.3,
      voiceOverUrl: null,
      voiceOverName: '',
      voiceOverVolume: 1,
      ttsScript: v.bottomHeadline,
      ttsLang: 'hi-IN',
      ttsRate: 1.0,
      ttsPitch: 1.0,
    },
    introOutro: {
      introEnabled: false,
      introDurationSec: 2.5,
      introTitle: v.badgeLabel ?? 'BREAKING NEWS',
      introSubtitle: 'LIVE EXCLUSIVE REPORT',
      introMediaUrl: null,
      introMediaType: 'card',
      outroEnabled: false,
      outroDurationSec: 3.0,
      outroTitle: 'THANKS FOR WATCHING',
      outroSubtitle: 'LIKE • SHARE • SUBSCRIBE',
      outroMediaUrl: null,
      outroMediaType: 'card',
    },
    templateSequence: [],
    sequenceEnabled: false,
  };
}
