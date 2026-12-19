import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Grid3X3,
  Image as ImageIcon,
  Inbox,
  Layers,
  ListChecks,
  Maximize2,
  Mic,
  MoveHorizontal,
  Music,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Timer,
  Trash2,
  TrendingUp,
  Type,
  Undo2,
  Upload,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { getCanvasLayoutBoxes, getSequenceTotalSeconds, hitTestCanvas } from '../engine/canvasRenderer';
import { detectTemplateZonesFromImage } from '../engine/zoneDetector';
import {
  COLOR_THEMES,
  NEWS_CATEGORIES,
  RESOLUTION_MAP,
  STOCK_NEWS_LINES,
  THEME_VARIANTS,
  WATERMARK_BADGES,
} from '../templates/presets';
import { STOCK_SCENES } from '../templates/stockScenes';
import {
  BgmType,
  CustomFrameItem,
  CustomZoneLayout,
  EditableTarget,
  EditorTool,
  LayoutVariant,
  MediaFitMode,
  NewsCategory,
  NewsProjectState,
  PipPosition,
  ResolutionPreset,
  TemplateSequenceItem,
  TextLayer,
  ThemeVariantItem,
} from '../types';
import { ALL_LANGUAGE_CODES, AppLanguageCode, LANGUAGE_PACKS } from '../i18n/languages';
import { StepThemePicker } from './StepThemePicker';
import { ZoneCheckModal } from './ZoneCheckModal';

interface Props {
  project: NewsProjectState;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  selectedTarget: EditableTarget | null;
  onSelectTarget: (target: EditableTarget | null) => void;
  showSafeGuides: boolean;
  onToggleSafeGuides: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isPlaying: boolean;
  elapsedSeconds: number;
  videoTime: number;
  videoDuration: number;
  onSeekMainVideo: (sec: number) => void;
  cameraActive: boolean;
  isExporting: boolean;
  isFinalizingExport: boolean;
  exportSeconds: number;
  exportTargetSeconds: number | null;
  exportedUrl: string | null;
  exportedExt: string;
  exportedSizeBytes: number;
  renderFps: number;
  onBack: () => void;
  onChange: (updater: (prev: NewsProjectState) => NewsProjectState) => void;
  onTogglePlay: () => void;
  onSyncStart: () => void;
  onSaveProject: () => void;
  onSaveBrandDefaults: () => void;
  onPlaySfx: (kind: 'breaking' | 'whoosh' | 'alert') => void;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onStartExport: (opts?: {
    durationSec?: number;
    fps?: 24 | 30 | 60;
    quality?: 'compact' | 'standard' | 'high';
    scale?: 'native' | 'fast-720p' | 'turbo-540p';
  }) => void;
  onStopExport: () => void;
  onPreviewPhase?: (phase: 'intro' | 'outro' | null) => void;
  onTakeSnapshot: () => void;
  onShareExport: () => void;
  onOpenRenderScreen: () => void;
  variants?: ThemeVariantItem[];
  categories?: NewsCategory[];
  favourites?: string[];
  customFrames?: CustomFrameItem[];
  isAdmin?: boolean;
  appLang?: AppLanguageCode;
  onToggleFavourite?: (id: string) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTimecode(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = Math.floor(sec % 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.00`;
}

export const EditorScreen: React.FC<Props> = ({
  project,
  canvasRef,
  selectedTarget,
  onSelectTarget,
  showSafeGuides,
  onToggleSafeGuides,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isPlaying,
  elapsedSeconds,
  videoTime,
  videoDuration,
  onSeekMainVideo,
  cameraActive,
  isExporting,
  isFinalizingExport,
  exportSeconds,
  exportTargetSeconds,
  exportedUrl,
  exportedExt,
  exportedSizeBytes,
  renderFps,
  onBack,
  onChange,
  onTogglePlay,
  onSyncStart,
  onSaveProject,
  onSaveBrandDefaults,
  onPlaySfx,
  onStartCamera,
  onStopCamera,
  onStartExport,
  onStopExport,
  onPreviewPhase,
  onTakeSnapshot,
  onShareExport,
  onOpenRenderScreen,
  variants = THEME_VARIANTS,
  categories = NEWS_CATEGORIES,
  favourites = [],
  customFrames = [],
  isAdmin = false,
  appLang = 'en',
  onToggleFavourite,
}) => {
  const [sampleLangTab, setSampleLangTab] = useState<AppLanguageCode>(appLang);
  const [studioStep, setStudioStep] = useState<'step1' | 'step2'>('step1');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [activePanel, setActivePanel] = useState<'clips' | EditorTool>('clips');
  const [activeTool, setActiveTool] = useState<EditorTool>('sticker');
  const [showQuickPickModal, setShowQuickPickModal] = useState(false);
  const [zoneVerifyState, setZoneVerifyState] = useState<{
    frameUrl: string;
    initialZones: CustomZoneLayout;
  } | null>(null);
  const [selectedPresetToAppend, setSelectedPresetToAppend] = useState<string>(
    variants[0]?.id || ''
  );
  const [textSubTab, setTextSubTab] = useState<'text' | 'recent' | 'stock'>('text');
  const [draftText, setDraftText] = useState('');
  const [recentTexts, setRecentTexts] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('samachar-banao-recent-texts-v1');
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return ['BREAKING NEWS: ताज़ा अपडेट', 'LIVE GROUND REPORT'];
  });

  const [fmtFont, setFmtFont] = useState<string>('Inter');
  const [fmtSize, setFmtSize] = useState(53);
  const [fmtColor, setFmtColor] = useState('#ffffff');
  const [fmtBgColor, setFmtBgColor] = useState('#7e2d40');
  const [fmtTransparentBg, setFmtTransparentBg] = useState(false);
  const [fmtBold, setFmtBold] = useState(true);
  const [fmtItalic, setFmtItalic] = useState(false);
  const [fmtAlign, setFmtAlign] = useState<'left' | 'center' | 'right'>('center');
  const [showLayerPosControls, setShowLayerPosControls] = useState(false);

  const [showTimelineModal, setShowTimelineModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFps, setExportFps] = useState<24 | 30 | 60>(24);
  const [exportQuality, setExportQuality] = useState<'compact' | 'standard' | 'high'>('compact');
  const [exportScale, setExportScale] = useState<'native' | 'fast-720p' | 'turbo-540p'>('fast-720p');
  const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);
  const [isPreviewCollapsed, setIsPreviewCollapsed] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [teleprompterRunning, setTeleprompterRunning] = useState(false);
  const [teleprompterSpeed, setTeleprompterSpeed] = useState(28);
  const teleprompterRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      if (window.innerWidth < 900) {
        setKeyboardOpen(vv.height < window.innerHeight * 0.72);
      } else {
        setKeyboardOpen(false);
      }
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    controlsRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [selectedTarget?.kind, activeTool]);

  useEffect(() => {
    if (!teleprompterRunning) return;
    const id = window.setInterval(() => {
      const el = teleprompterRef.current;
      if (!el) return;
      el.scrollTop += 1;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        el.scrollTop = 0;
      }
    }, Math.max(16, Math.round(1200 / teleprompterSpeed)));
    return () => clearInterval(id);
  }, [teleprompterRunning, teleprompterSpeed]);

  const [isRecordingVo, setIsRecordingVo] = useState(false);
  const [voSeconds, setVoSeconds] = useState(0);
  const [voError, setVoError] = useState<string | null>(null);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const voRecorderRef = useRef<MediaRecorder | null>(null);
  const voChunksRef = useRef<Blob[]>([]);
  const voTimerRef = useRef<number | null>(null);
  const mainFileInputRef = useRef<HTMLInputElement | null>(null);

  const dragRef = useRef<{
    kind: 'text-layer' | 'pip-media' | 'sticker-image';
    id?: string;
    moved: boolean;
  } | null>(null);

  const selectedLayerId = selectedTarget?.kind === 'text-layer' ? selectedTarget.id : null;
  const activeLayer = project.textLayers.find((l) => l.id === selectedLayerId) ?? null;

  // Compute exact normalized positions for on-canvas pencil edit badges
  const canvasBoxPositions = useMemo(() => {
    const boxes = getCanvasLayoutBoxes(project);
    const toPct = (b: { x: number; y: number; w: number; h: number } | null) =>
      b
        ? {
            left: `${((b.x + b.w / 2) / boxes.W) * 100}%`,
            top: `${((b.y + b.h / 2) / boxes.H) * 100}%`,
            visible: true,
          }
        : { left: '50%', top: '50%', visible: false };
    return {
      mainMedia: toPct(boxes.mainMedia),
      topBar: toPct(boxes.topBar),
      liveBadge: toPct(boxes.liveBadge),
      lowerHeadline: toPct(boxes.lowerHeadline),
    };
  }, [project]);
  const mainBoxCenter = canvasBoxPositions.mainMedia;

  const projectSlides = project.templateSequence ?? [];
  const totalSlideTabs = Math.max(1, projectSlides.length);

  const makeSlideItemFromProject = (p: NewsProjectState, title?: string): TemplateSequenceItem => ({
    id: `seq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || p.name || 'Slide',
    durationSec: 5,
    layoutVariant: p.layoutVariant,
    frameStyle: p.frameStyle,
    topText: p.topBar.text,
    headlineBadge: p.headline.badgeLabel,
    headlineTitle: p.headline.title,
    storyBody: p.headline.storyBody,
    accentColor: p.headline.badgeBg,
    bannerBg: p.headline.bannerBg,
    bannerTextColor: p.headline.textColor,
    sceneMediaUrl: p.mainMedia.type === 'image' ? p.mainMedia.url : null,
  });

  const handleSelectSlide = (idx: number) => {
    setActiveSlideIdx(idx);
    const slide = projectSlides[idx];
    if (slide) {
      onChange((p) => ({
        ...p,
        layoutVariant: slide.layoutVariant,
        frameStyle: slide.frameStyle,
        topBar: { ...p.topBar, text: slide.topText, bgColor: slide.accentColor },
        headline: {
          ...p.headline,
          badgeLabel: slide.headlineBadge,
          title: slide.headlineTitle,
          storyBody: slide.storyBody,
          badgeBg: slide.accentColor,
          bannerBg: slide.bannerBg,
          textColor: slide.bannerTextColor,
        },
      }));
    }
    setStudioStep('step1');
  };

  const handleAddSlide = () => {
    const newIdx = projectSlides.length === 0 ? 1 : projectSlides.length;
    onChange((p) => {
      const existing = p.templateSequence ?? [];
      const baseList = existing.length > 0 ? existing : [makeSlideItemFromProject(p, 'Slide 1')];
      const added = makeSlideItemFromProject(p, `Slide ${baseList.length + 1}`);
      return {
        ...p,
        sequenceEnabled: true,
        templateSequence: [...baseList, added],
      };
    });
    setActiveSlideIdx(newIdx);
    setStudioStep('step2');
  };

  const handleDuplicateSlide = () => {
    const nextIdx = projectSlides.length === 0 ? 1 : activeSlideIdx + 1;
    onChange((p) => {
      const existing = p.templateSequence ?? [];
      const baseList = existing.length > 0 ? existing : [makeSlideItemFromProject(p, 'Slide 1')];
      const src = baseList[Math.min(activeSlideIdx, baseList.length - 1)];
      const clone: TemplateSequenceItem = {
        ...src,
        id: `seq-${Date.now()}`,
        title: `${src.title} Copy`,
      };
      const out = [...baseList];
      out.splice(nextIdx, 0, clone);
      return {
        ...p,
        sequenceEnabled: true,
        templateSequence: out,
      };
    });
    setActiveSlideIdx(nextIdx);
  };

  const handleDeleteSlide = () => {
    if (projectSlides.length > 1) {
      const nextIdx = Math.max(0, activeSlideIdx - 1);
      onChange((p) => {
        const list = (p.templateSequence ?? []).filter((_, idx) => idx !== activeSlideIdx);
        return {
          ...p,
          templateSequence: list,
          sequenceEnabled: list.length > 1,
        };
      });
      setActiveSlideIdx(nextIdx);
    } else {
      onChange((p) => ({
        ...p,
        templateSequence: [],
        sequenceEnabled: false,
        mainMedia: {
          ...p.mainMedia,
          type: 'demo',
          url: null,
          slideshowUrls: [],
          name: 'Blank Studio Scene',
        },
      }));
      setActiveSlideIdx(0);
      setActivePanel('clips');
    }
  };

  const handleApplyStep2Template = (v: ThemeVariantItem) => {
    onChange((p) => {
      const seq = p.templateSequence ?? [];
      const updatedSeq =
        seq.length > 0
          ? seq.map((it, idx) =>
              idx === activeSlideIdx
                ? {
                    ...it,
                    title: v.title,
                    layoutVariant: v.layoutVariant,
                    frameStyle: v.frameStyle ?? 'none',
                    topText: v.topHeadline,
                    headlineBadge: v.badgeLabel ?? it.headlineBadge,
                    headlineTitle: v.bottomHeadline,
                    storyBody: v.storyBody ?? it.storyBody,
                    accentColor: v.accentColor,
                    bannerBg: v.bannerBg,
                    bannerTextColor: v.bannerTextColor ?? '#ffffff',
                  }
                : it
            )
          : seq;
      return {
        ...p,
        name: v.title,
        themeId: v.themeId,
        layoutVariant: v.layoutVariant,
        frameOverlayUrl: v.frameOverlayUrl ?? null,
        customZones: v.customZones ?? null,
        frameStyle: v.frameStyle ?? p.frameStyle,
        topBar: {
          ...p.topBar,
          bgColor: v.accentColor,
          text: v.topHeadline || p.topBar.text,
        },
        headline: {
          ...p.headline,
          badgeLabel: v.badgeLabel ?? p.headline.badgeLabel,
          badgeBg: v.accentColor,
          bannerBg: v.bannerBg,
          textColor: v.bannerTextColor ?? p.headline.textColor,
          title: v.bottomHeadline || p.headline.title,
          storyBody: v.storyBody ?? p.headline.storyBody,
          storyBgTop: v.accentColor,
          captionBg: v.accentColor,
        },
        ticker: { ...p.ticker, labelBg: v.accentColor },
        templateSequence: updatedSeq,
      };
    });
    setStudioStep('step1');
  };

  const openToolPanel = (tool: EditorTool) => {
    setActiveTool(tool);
    setActivePanel((curr) => (curr === tool ? 'clips' : tool));
    setStudioStep('step1');
  };

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
      xPct: Math.max(0, Math.min(100, ((clientX - rect.left) / Math.max(1, rect.width)) * 100)),
      yPct: Math.max(0, Math.min(100, ((clientY - rect.top) / Math.max(1, rect.height)) * 100)),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    if (!pt) return;
    const target = hitTestCanvas(pt.x, pt.y, project);
    onSelectTarget(target);

    if (target.kind === 'text-layer') {
      dragRef.current = { kind: 'text-layer', id: target.id, moved: false };
      setActiveTool('sticker');
      setActivePanel('sticker');
      setShowLayerPosControls(true);
    } else if (target.kind === 'sticker-image') {
      dragRef.current = { kind: 'sticker-image', moved: false };
      setActiveTool('sticker');
      setActivePanel('sticker');
    } else if (target.kind === 'pip-media') {
      dragRef.current = { kind: 'pip-media', moved: false };
      setActiveTool('lband');
      setActivePanel('lband');
    } else {
      dragRef.current = null;
      if (target.kind === 'ticker') {
        setActiveTool('scroll');
        setActivePanel('scroll');
      } else if (target.kind === 'logo' || target.kind === 'live-badge') {
        setActiveTool('logo');
        setActivePanel('logo');
      } else if (target.kind === 'lband') {
        setActiveTool('lband');
        setActivePanel('lband');
      } else {
        setActiveTool('sticker');
        setActivePanel('sticker');
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    if (!pt) return;
    dragRef.current.moved = true;

    if (dragRef.current.kind === 'text-layer' && dragRef.current.id) {
      const id = dragRef.current.id;
      onChange((p) => ({
        ...p,
        textLayers: p.textLayers.map((l) =>
          l.id === id ? { ...l, x: Math.round(pt.xPct), y: Math.round(pt.yPct) } : l
        ),
      }));
    } else if (dragRef.current.kind === 'pip-media') {
      onChange((p) => ({
        ...p,
        pipMedia: {
          ...p.pipMedia,
          position: 'custom',
          x: Math.round(pt.xPct),
          y: Math.round(pt.yPct),
        },
      }));
    } else if (dragRef.current.kind === 'sticker-image') {
      onChange((p) => ({
        ...p,
        watermark: {
          ...p.watermark,
          imageX: Math.round(pt.xPct),
          imageY: Math.round(pt.yPct),
        },
      }));
    }
  };

  const handleCanvasPointerUp = () => {
    dragRef.current = null;
  };

  const handleMainUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    onChange((p) => ({
      ...p,
      mainMedia: {
        ...p.mainMedia,
        type: isVideo ? 'video' : 'image',
        url,
        slideshowUrls: [],
        name: file.name,
      },
    }));
  };

  const handleSlideshowUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    const urls = files.map((f) => URL.createObjectURL(f));
    onChange((p) => ({
      ...p,
      mainMedia: {
        ...p.mainMedia,
        type: 'slideshow',
        url: urls[0],
        slideshowUrls: urls,
        name: `${files.length} Photo Slideshow`,
      },
    }));
  };

  const handlePipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (cameraActive) onStopCamera();
    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    onChange((p) => ({
      ...p,
      pipMedia: {
        ...p.pipMedia,
        enabled: true,
        type: isVideo ? 'video' : 'image',
        url,
        name: file.name,
      },
    }));
  };

  const handleAddTextLayer = (customText?: string) => {
    const txt = (customText ?? draftText).trim();
    if (!txt) return;
    const newLayer: TextLayer = {
      id: `txt-${Date.now()}`,
      text: txt,
      fontFamily: fmtFont,
      fontSize: fmtSize,
      color: fmtColor,
      bgColor: fmtTransparentBg ? 'transparent' : fmtBgColor,
      bold: fmtBold,
      italic: fmtItalic,
      align: fmtAlign,
      x: 50,
      y: 26 + (project.textLayers.length % 4) * 11,
    };
    onChange((p) => ({ ...p, textLayers: [...p.textLayers, newLayer] }));
    onSelectTarget({ kind: 'text-layer', id: newLayer.id });
    setRecentTexts((prev) => {
      const next = [txt, ...prev.filter((t) => t !== txt)].slice(0, 12);
      try {
        localStorage.setItem('samachar-banao-recent-texts-v1', JSON.stringify(next));
      } catch {
        // ignore storage quota error
      }
      return next;
    });
    if (!customText) setDraftText('');
  };

  const updateSelectedLayer = (patch: Partial<TextLayer>) => {
    if (!selectedLayerId) return;
    onChange((p) => ({
      ...p,
      textLayers: p.textLayers.map((l) => (l.id === selectedLayerId ? { ...l, ...patch } : l)),
    }));
  };

  const startVoRecord = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      voChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) voChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(voChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        stream.getTracks().forEach((t) => t.stop());
        onChange((p) => ({ ...p, audio: { ...p.audio, voiceOverUrl: url } }));
      };
      voRecorderRef.current = rec;
      rec.start();
      setVoError(null);
      setVoSeconds(0);
      setIsRecordingVo(true);
      voTimerRef.current = window.setInterval(() => setVoSeconds((s) => s + 1), 1000);
    } catch {
      setVoError('Microphone permission is required for voice-over recording.');
    }
  };

  const stopVoRecord = () => {
    voRecorderRef.current?.stop();
    setIsRecordingVo(false);
    if (voTimerRef.current) {
      clearInterval(voTimerRef.current);
      voTimerRef.current = null;
    }
  };

  const toggleTts = () => {
    if (!('speechSynthesis' in window)) return;
    if (ttsSpeaking) {
      window.speechSynthesis.cancel();
      setTtsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(project.audio.ttsScript || project.headline.title);
    utter.lang = project.audio.ttsLang;
    utter.rate = project.audio.ttsRate;
    utter.onend = () => setTtsSpeaking(false);
    utter.onerror = () => setTtsSpeaking(false);
    setTtsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const dockTools: { id: EditorTool; label: string; title: string; icon: React.ReactNode }[] = [
    { id: 'bgm', label: 'BGM', title: 'Background Music & FX', icon: <Music size={17} /> },
    { id: 'voice', label: 'Voice', title: 'Anchor Voice & Teleprompter', icon: <Mic size={17} /> },
    { id: 'logo', label: 'Logo', title: 'Channel Branding & LIVE', icon: <ImageIcon size={17} /> },
    { id: 'scroll', label: 'Scroll', title: 'Breaking Ticker & Speed', icon: <MoveHorizontal size={17} /> },
    { id: 'lband', label: 'L Band', title: 'Side L-Band & Points', icon: <Layers size={17} /> },
    { id: 'sticker', label: 'Sticker', title: 'Headlines, Text & Stickers', icon: <Type size={17} /> },
    { id: 'frame', label: 'Frame', title: 'Theme Layout, Frames & Filters', icon: <RefreshCw size={17} /> },
  ];
  const currentToolMeta = dockTools.find((t) => t.id === activeTool);

  // Contextual Inspector when any canvas zone is tapped
  const renderSelectedInspector = () => {
    if (!selectedTarget) return null;

    const closeHeader = (title: string) => (
      <div className="ui-card-title">
        <span style={{ color: '#7e2d40' }}>Editing: {title}</span>
        <button
          type="button"
          className="icon-btn"
          style={{ width: 26, height: 26 }}
          onClick={() => onSelectTarget(null)}
        >
          <X size={15} />
        </button>
      </div>
    );

    if (selectedTarget.kind === 'top-bar') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Top Header Bar')}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Show Top Header Bar</span>
            <input
              type="checkbox"
              checked={project.topBar.enabled}
              onChange={(e) =>
                onChange((p) => ({ ...p, topBar: { ...p.topBar, enabled: e.target.checked } }))
              }
            />
          </div>
          <div className="ui-field">
            <label>Top Header Text</label>
            <input
              type="text"
              value={project.topBar.text}
              onChange={(e) =>
                onChange((p) => ({ ...p, topBar: { ...p.topBar, text: e.target.value } }))
              }
            />
            <div className="ui-pill-row" style={{ marginTop: 6 }}>
              {[
                'BREAKING NEWS • बड़ी खबर LIVE',
                'EXCLUSIVE GROUND REPORT 24x7',
                'TOP HEADLINES • इस वक्त की प्रमुख खबरें',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="ui-pill"
                  style={{ fontSize: 10.5, padding: '3px 8px', minHeight: 0 }}
                  onClick={() =>
                    onChange((p) => ({ ...p, topBar: { ...p.topBar, text: preset } }))
                  }
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Bar Color</label>
              <input
                type="color"
                value={project.topBar.bgColor}
                onChange={(e) =>
                  onChange((p) => ({ ...p, topBar: { ...p.topBar, bgColor: e.target.value } }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Text Color</label>
              <input
                type="color"
                value={project.topBar.textColor}
                onChange={(e) =>
                  onChange((p) => ({ ...p, topBar: { ...p.topBar, textColor: e.target.value } }))
                }
              />
            </div>
          </div>
          <div className="ui-field" style={{ marginBottom: 0 }}>
            <label>Text Size ({Math.round(project.topBar.fontSize * 100)}%)</label>
            <input
              type="range"
              min={0.65}
              max={1.4}
              step={0.05}
              value={project.topBar.fontSize}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  topBar: { ...p.topBar, fontSize: parseFloat(e.target.value) },
                }))
              }
            />
          </div>
        </div>
      );
    }

    if (selectedTarget.kind === 'story-panel') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Story Box Panel')}
          <div className="ui-field">
            <label>Story Paragraph Text</label>
            <textarea
              rows={3}
              value={project.headline.storyBody}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  headline: { ...p.headline, storyBody: e.target.value },
                }))
              }
            />
          </div>
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Font Size ({Math.round(project.headline.storyFontSize * 100)}%)</label>
              <input
                type="range"
                min={0.65}
                max={1.5}
                step={0.05}
                value={project.headline.storyFontSize}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, storyFontSize: parseFloat(e.target.value) },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Alignment</label>
              <div className="ui-pill-row">
                {(['left', 'center', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    className={`ui-pill ${project.headline.storyAlign === al ? 'active' : ''}`}
                    onClick={() =>
                      onChange((p) => ({ ...p, headline: { ...p.headline, storyAlign: al } }))
                    }
                  >
                    {al}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="ui-grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
            <div className="ui-field">
              <label>Top Bg</label>
              <input
                type="color"
                value={project.headline.storyBgTop}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, storyBgTop: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Bottom Bg</label>
              <input
                type="color"
                value={project.headline.storyBgBottom}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, storyBgBottom: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Text</label>
              <input
                type="color"
                value={project.headline.storyTextColor}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, storyTextColor: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        </div>
      );
    }

    if (selectedTarget.kind === 'sticker-image' && project.watermark.imageUrl) {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Overlay Sticker / QR Image (Drag on Preview)')}
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Size ({project.watermark.imageScale}%)</label>
              <input
                type="range"
                min={6}
                max={45}
                value={project.watermark.imageScale}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    watermark: { ...p.watermark, imageScale: parseInt(e.target.value, 10) },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Opacity ({Math.round(project.watermark.opacity * 100)}%)</label>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={project.watermark.opacity}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    watermark: { ...p.watermark, opacity: parseFloat(e.target.value) },
                  }))
                }
              />
            </div>
          </div>
          <button
            type="button"
            className="ui-btn"
            onClick={() => {
              onChange((p) => ({ ...p, watermark: { ...p.watermark, imageUrl: null } }));
              onSelectTarget(null);
            }}
          >
            <Trash2 size={14} /> Remove Sticker Image
          </button>
        </div>
      );
    }

    if (selectedTarget.kind === 'main-media') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Main Video / Photo / Slideshow')}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <button
              type="button"
              className="ui-btn primary"
              onClick={() => mainFileInputRef.current?.click()}
            >
              <Video size={14} /> Video / Photo
            </button>
            <label className="ui-btn" style={{ cursor: 'pointer' }}>
              <ImageIcon size={14} /> Multi-Photo Slideshow
              <input type="file" accept="image/*" multiple hidden onChange={handleSlideshowUpload} />
            </label>
            {project.mainMedia.url && (
              <button
                type="button"
                className="ui-btn"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    mainMedia: {
                      ...p.mainMedia,
                      type: 'demo',
                      url: null,
                      slideshowUrls: [],
                      name: 'Empty Slot',
                    },
                  }))
                }
              >
                <Trash2 size={14} /> Clear
              </button>
            )}
          </div>
          {project.mainMedia.type === 'slideshow' && (
            <div className="ui-field">
              <label>
                Slide Duration ({project.mainMedia.slideDurationSec}s •{' '}
                {project.mainMedia.slideshowUrls.length} photos)
              </label>
              <div className="ui-pill-row">
                {[3, 4, 5, 6].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    className={`ui-pill ${project.mainMedia.slideDurationSec === sec ? 'active' : ''}`}
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        mainMedia: { ...p.mainMedia, slideDurationSec: sec },
                      }))
                    }
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          )}
          {project.mainMedia.type === 'demo' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Animated Studio Backdrop</span>
              <input
                type="checkbox"
                checked={project.mainMedia.useStudioBackdrop}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    mainMedia: { ...p.mainMedia, useStudioBackdrop: e.target.checked },
                  }))
                }
              />
            </div>
          )}
          <div className="ui-field">
            <label>Framing Mode</label>
            <div className="ui-pill-row">
              {(['cover', 'blur-bg', 'contain'] as MediaFitMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`ui-pill ${project.mainMedia.fitMode === m ? 'active' : ''}`}
                  onClick={() =>
                    onChange((p) => ({ ...p, mainMedia: { ...p.mainMedia, fitMode: m } }))
                  }
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          {(project.mainMedia.type === 'image' || project.mainMedia.type === 'slideshow') && (
            <div className="ui-field">
              <label>Photo Motion (Ken Burns)</label>
              <div className="ui-pill-row">
                {(
                  [
                    { id: 'none', label: 'Static' },
                    { id: 'zoom-in', label: 'Zoom In' },
                    { id: 'zoom-out', label: 'Zoom Out' },
                    { id: 'pan', label: 'Slow Pan' },
                  ] as const
                ).map((kb) => (
                  <button
                    key={kb.id}
                    type="button"
                    className={`ui-pill ${project.mainMedia.kenBurns === kb.id ? 'active' : ''}`}
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        mainMedia: { ...p.mainMedia, kenBurns: kb.id },
                      }))
                    }
                  >
                    {kb.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {project.mainMedia.type === 'video' && (
            <>
              <div className="ui-field">
                <label>Playback Speed</label>
                <div className="ui-pill-row">
                  {[0.5, 1, 1.25, 1.5, 2].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      className={`ui-pill ${project.mainMedia.playbackRate === spd ? 'active' : ''}`}
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          mainMedia: { ...p.mainMedia, playbackRate: spd },
                        }))
                      }
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
              <div className="ui-field">
                <label>
                  Video Volume ({project.mainMedia.muted ? 'Muted' : `${Math.round(project.mainMedia.volume * 100)}%`})
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={project.mainMedia.muted ? 0 : project.mainMedia.volume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    onChange((p) => ({
                      ...p,
                      mainMedia: { ...p.mainMedia, volume: v, muted: v === 0 },
                    }));
                  }}
                />
              </div>
            </>
          )}

          {/* Color Filter Presets & Sliders */}
          <div className="ui-field" style={{ marginTop: 6 }}>
            <label>Color Filter</label>
            <div className="ui-pill-row">
              {(
                [
                  { id: 'none', label: 'Original', b: 100, c: 100, s: 100 },
                  { id: 'crisp', label: 'Studio Crisp', b: 106, c: 118, s: 112 },
                  { id: 'warm', label: 'Cinema Warm', b: 102, c: 110, s: 115 },
                  { id: 'urgent', label: 'High Contrast', b: 96, c: 132, s: 125 },
                  { id: 'bw', label: 'Archive B&W', b: 104, c: 122, s: 0 },
                ] as const
              ).map((fp) => (
                <button
                  key={fp.id}
                  type="button"
                  className={`ui-pill ${project.videoFilter.preset === fp.id ? 'active' : ''}`}
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      videoFilter: {
                        preset: fp.id,
                        brightness: fp.b,
                        contrast: fp.c,
                        saturate: fp.s,
                      },
                    }))
                  }
                >
                  {fp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ui-grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr', marginTop: 4 }}>
            <div className="ui-field" style={{ marginBottom: 0 }}>
              <label>Bright ({project.videoFilter.brightness}%)</label>
              <input
                type="range"
                min={60}
                max={140}
                value={project.videoFilter.brightness}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    videoFilter: { ...p.videoFilter, brightness: parseInt(e.target.value, 10) },
                  }))
                }
              />
            </div>
            <div className="ui-field" style={{ marginBottom: 0 }}>
              <label>Contrast ({project.videoFilter.contrast}%)</label>
              <input
                type="range"
                min={70}
                max={150}
                value={project.videoFilter.contrast}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    videoFilter: { ...p.videoFilter, contrast: parseInt(e.target.value, 10) },
                  }))
                }
              />
            </div>
            <div className="ui-field" style={{ marginBottom: 0 }}>
              <label>Color ({project.videoFilter.saturate}%)</label>
              <input
                type="range"
                min={0}
                max={180}
                value={project.videoFilter.saturate}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    videoFilter: { ...p.videoFilter, saturate: parseInt(e.target.value, 10) },
                  }))
                }
              />
            </div>
          </div>
        </div>
      );
    }

    if (selectedTarget.kind === 'dual-captions') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Split Box Labels')}
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Left Label</label>
              <input
                type="text"
                value={project.headline.leftCaption}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, leftCaption: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Right Label</label>
              <input
                type="text"
                value={project.headline.rightCaption}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, rightCaption: e.target.value },
                  }))
                }
              />
            </div>
          </div>
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Strip Color</label>
              <input
                type="color"
                value={project.headline.captionBg}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, captionBg: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Text Color</label>
              <input
                type="color"
                value={project.headline.captionTextColor}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, captionTextColor: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        </div>
      );
    }

    if (selectedTarget.kind === 'lower-headline') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Lower-Third Breaking Banner')}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Show Headline Banner</span>
            <input
              type="checkbox"
              checked={project.headline.enabled}
              onChange={(e) =>
                onChange((p) => ({ ...p, headline: { ...p.headline, enabled: e.target.checked } }))
              }
            />
          </div>
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Left Badge Text</label>
              <input
                type="text"
                value={project.headline.badgeLabel}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, badgeLabel: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Font Size ({Math.round(project.headline.fontSize * 100)}%)</label>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={project.headline.fontSize}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, fontSize: parseFloat(e.target.value) },
                  }))
                }
              />
            </div>
          </div>
          <div className="ui-field">
            <label>Headline Text</label>
            <input
              type="text"
              value={project.headline.title}
              onChange={(e) =>
                onChange((p) => ({ ...p, headline: { ...p.headline, title: e.target.value } }))
              }
            />
          </div>
          <div className="ui-grid-colors">
            <div className="ui-field">
              <label>Badge Bg</label>
              <input
                type="color"
                value={project.headline.badgeBg}
                onChange={(e) =>
                  onChange((p) => ({ ...p, headline: { ...p.headline, badgeBg: e.target.value } }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Badge Txt</label>
              <input
                type="color"
                value={project.headline.badgeTextColor}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, badgeTextColor: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Banner Bg</label>
              <input
                type="color"
                value={project.headline.bannerBg}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, bannerBg: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Text</label>
              <input
                type="color"
                value={project.headline.textColor}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    headline: { ...p.headline, textColor: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        </div>
      );
    }

    if (selectedTarget.kind === 'info-widget') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('Weather / Score / Market Pill')}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Show Info Pill on Screen</span>
            <input
              type="checkbox"
              checked={project.infoWidget.enabled}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  infoWidget: { ...p.infoWidget, enabled: e.target.checked },
                }))
              }
            />
          </div>
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Label (e.g. DELHI / IND)</label>
              <input
                type="text"
                value={project.infoWidget.label}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    infoWidget: { ...p.infoWidget, label: e.target.value },
                  }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Value (e.g. 26°C / 248-3)</label>
              <input
                type="text"
                value={project.infoWidget.value}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    infoWidget: { ...p.infoWidget, value: e.target.value },
                  }))
                }
              />
            </div>
          </div>
          <div className="ui-field" style={{ marginBottom: 0 }}>
            <label>Pill Background</label>
            <input
              type="color"
              value={project.infoWidget.bgColor}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  infoWidget: { ...p.infoWidget, bgColor: e.target.value },
                }))
              }
            />
          </div>
        </div>
      );
    }

    if (selectedTarget.kind === 'live-badge') {
      return (
        <div className="ui-card" style={{ borderColor: '#7e2d40' }}>
          {closeHeader('LIVE Status Pill')}
          <div className="ui-grid-2">
            <div className="ui-field">
              <label>Badge Text (clear to hide)</label>
              <input
                type="text"
                value={project.channel.badgeText}
                onChange={(e) =>
                  onChange((p) => ({ ...p, channel: { ...p.channel, badgeText: e.target.value } }))
                }
              />
            </div>
            <div className="ui-field">
              <label>Pill Bg Color</label>
              <input
                type="color"
                value={project.channel.badgeBg}
                onChange={(e) =>
                  onChange((p) => ({ ...p, channel: { ...p.channel, badgeBg: e.target.value } }))
                }
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Blinking Red Dot</span>
            <input
              type="checkbox"
              checked={project.channel.showLiveDot}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  channel: { ...p.channel, showLiveDot: e.target.checked },
                }))
              }
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Show Live Clock</span>
            <input
              type="checkbox"
              checked={project.channel.showClock}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  channel: { ...p.channel, showClock: e.target.checked },
                }))
              }
            />
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      <input
        ref={mainFileInputRef}
        type="file"
        accept="video/*,image/*"
        hidden
        onChange={handleMainUpload}
      />

      {/* Royal Purple Studio Header (Matching Step-1 / Step-2 Studio) */}
      <header className="editor-header studio-purple-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onBack}
            aria-label="Home"
            title="Home"
            style={{ width: 'auto', padding: '4px 6px', gap: 4, display: 'inline-flex', alignItems: 'center' }}
          >
            <ArrowLeft size={20} />
            <span style={{ fontSize: 14, fontWeight: 700 }}>Home</span>
          </button>

          <button
            type="button"
            className="studio-header-step-btn"
            onClick={() => setStudioStep((s) => (s === 'step1' ? 'step2' : 'step1'))}
            title="Switch between Step-1 Edit Studio & Step-2 Templates"
          >
            <span>Step-{activeSlideIdx + 1}</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            style={{ width: 32, height: 32, opacity: canUndo ? 1 : 0.4 }}
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            style={{ width: 32, height: 32, opacity: canRedo ? 1 : 0.4 }}
          >
            <Redo2 size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={handleDeleteSlide}
            title={projectSlides.length > 1 ? 'Delete Current Slide' : 'Reset Media'}
            aria-label="Delete Slide"
            style={{ width: 32, height: 32 }}
          >
            <Trash2 size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={handleDuplicateSlide}
            title="Duplicate Slide"
            aria-label="Duplicate Slide"
            style={{ width: 32, height: 32 }}
          >
            <Copy size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={handleAddSlide}
            title="Add New Slide (Step-2)"
            aria-label="Add Slide"
            style={{ width: 32, height: 32 }}
          >
            <Plus size={20} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onSaveProject}
            title="Save Draft"
            aria-label="Save Draft"
            style={{ width: 32, height: 32 }}
          >
            <Save size={16} />
          </button>
          <button
            type="button"
            className="studio-header-export-btn"
            onClick={onOpenRenderScreen}
          >
            <Upload size={14} /> Export
          </button>
        </div>
      </header>

      {/* Slide Tabs Strip [1] [2] ... + Resolution & Step Switcher */}
      <div className="slide-tabs-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {Array.from({ length: totalSlideTabs }).map((_, idx) => (
            <button
              key={`slide-${idx}`}
              type="button"
              className={`slide-num-tab ${activeSlideIdx === idx ? 'active' : ''}`}
              onClick={() => handleSelectSlide(idx)}
            >
              {idx + 1}
            </button>
          ))}
          <button
            type="button"
            className="slide-num-tab"
            onClick={handleAddSlide}
            title="Add Slide"
            style={{ background: '#f5f3ff', color: '#6d28d9', border: '1px solid #ddd6fe' }}
          >
            +
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className={`studio-pill-btn ${studioStep === 'step2' ? 'active' : ''}`}
            style={{ padding: '4px 10px', fontSize: 11.5 }}
            onClick={() => setStudioStep((s) => (s === 'step1' ? 'step2' : 'step1'))}
          >
            <Palette size={12} /> {studioStep === 'step1' ? 'Templates' : 'Back to Editor'}
          </button>
          <select
            className="res-select"
            value={project.resolution}
            onChange={(e) => {
              const res = e.target.value as ResolutionPreset;
              onChange((p) => ({
                ...p,
                resolution: res,
                aspectRatio: RESOLUTION_MAP[res].aspectRatio,
              }));
            }}
          >
            {(Object.keys(RESOLUTION_MAP) as ResolutionPreset[]).map((r) => (
              <option key={r} value={r}>
                {RESOLUTION_MAP[r].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {studioStep === 'step2' ? (
        <StepThemePicker
          variants={variants}
          categories={categories}
          favourites={favourites}
          customFrames={customFrames}
          isAdmin={isAdmin}
          introEnabled={Boolean(project.introOutro?.introEnabled)}
          introMediaUrl={project.introOutro?.introMediaUrl ?? null}
          onToggleFavourite={(id) => onToggleFavourite?.(id)}
          onSelectTemplate={handleApplyStep2Template}
          onAddIntroVideo={(file) => {
            const url = URL.createObjectURL(file);
            onChange((p) => ({
              ...p,
              introOutro: {
                ...p.introOutro!,
                introEnabled: true,
                introMediaType: 'video',
                introMediaUrl: url,
                introDurationSec: p.introOutro?.introDurationSec || 3,
              },
            }));
          }}
          onClearIntro={() =>
            onChange((p) => ({
              ...p,
              introOutro: {
                ...p.introOutro!,
                introEnabled: false,
                introMediaUrl: null,
              },
            }))
          }
          onApplyCustomFrame={(url, zones) => {
            if (zones) {
              onChange((p) => ({ ...p, frameOverlayUrl: url, customZones: zones }));
              setStudioStep('step1');
            } else {
              void detectTemplateZonesFromImage(url).then(({ zones: detected }) => {
                onChange((p) => ({ ...p, frameOverlayUrl: url, customZones: detected }));
                setZoneVerifyState({ frameUrl: url, initialZones: detected });
                setStudioStep('step1');
              });
            }
          }}
        />
      ) : (
      <div className="editor-desktop-frame">
        <div className="editor-workspace">
        {/* Interactive Preview Stage */}
        <section className="editor-preview-wrap">
          <div
            className="canvas-box"
            style={{
              display: !isPreviewCollapsed && (!keyboardOpen || isExporting) ? 'flex' : 'none',
            }}
          >
              <canvas
                ref={canvasRef}
                className="editor-canvas"
                style={{
                  touchAction: 'none',
                  cursor: 'pointer',
                  maxHeight: isFullscreenPreview ? '74dvh' : undefined,
                }}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
              />

              {/* Direct On-Canvas Pencil Badges (Matching Screenshot 1) */}
              {canvasBoxPositions.topBar.visible && (
                <button
                  type="button"
                  className="canvas-zone-pencil-badge"
                  style={{ left: canvasBoxPositions.topBar.left, top: canvasBoxPositions.topBar.top }}
                  title="Edit Top Header Strip"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTarget({ kind: 'top-bar' });
                    setActiveTool('sticker');
                    setActivePanel('sticker');
                  }}
                >
                  <Pencil size={12} />
                </button>
              )}

              {canvasBoxPositions.liveBadge.visible && (
                <button
                  type="button"
                  className="canvas-zone-pencil-badge"
                  style={{ left: canvasBoxPositions.liveBadge.left, top: canvasBoxPositions.liveBadge.top }}
                  title="Edit Live / Location Badge"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTarget({ kind: 'live-badge' });
                    setActiveTool('logo');
                    setActivePanel('logo');
                  }}
                >
                  <Pencil size={12} />
                </button>
              )}

              {canvasBoxPositions.lowerHeadline.visible && (
                <button
                  type="button"
                  className="canvas-zone-pencil-badge"
                  style={{ left: canvasBoxPositions.lowerHeadline.left, top: canvasBoxPositions.lowerHeadline.top }}
                  title="Edit Breaking Banner Headline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTarget({ kind: 'lower-headline' });
                    setActiveTool('sticker');
                    setActivePanel('sticker');
                  }}
                >
                  <Pencil size={12} />
                </button>
              )}

              {mainBoxCenter.visible && project.mainMedia.type === 'demo' && (
                <button
                  type="button"
                  className="canvas-pencil-btn"
                  style={{ left: mainBoxCenter.left, top: mainBoxCenter.top, transform: 'translate(-50%, -50%)' }}
                  title="Add video or photo"
                  onClick={() => mainFileInputRef.current?.click()}
                >
                  <Pencil size={16} />
                </button>
              )}
              {project.mainMedia.type !== 'demo' && (
                <button
                  type="button"
                  onClick={() => mainFileInputRef.current?.click()}
                  style={{
                    position: 'absolute',
                    left: 10,
                    bottom: 10,
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 999,
                    background: 'rgba(20, 20, 24, 0.82)',
                    backdropFilter: 'blur(4px)',
                    color: '#fff',
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '5px 10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <Pencil size={11} /> Swap Media
                </button>
              )}
              <div
                className="desktop-only-flex"
                style={{
                  position: 'absolute',
                  right: 10,
                  top: 10,
                  borderRadius: 999,
                  background: 'rgba(17, 13, 15, 0.72)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: 'rgba(255,255,255,0.88)',
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: '3px 9px',
                  pointerEvents: 'none',
                }}
              >
                {RESOLUTION_MAP[project.resolution].width}×{RESOLUTION_MAP[project.resolution].height} • {project.aspectRatio}
              </div>
          </div>

          {/* Timecode & Playback Bar */}
          <div className="transport-strip">
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <button
                type="button"
                className="studio-pill-btn active"
                style={{ padding: '4px 10px', fontSize: 11.5 }}
                onClick={onTogglePlay}
              >
                {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                className={`ui-pill ${isPreviewCollapsed ? 'active' : ''}`}
                style={{ padding: '4px 8px', display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11 }}
                onClick={() => setIsPreviewCollapsed((v) => !v)}
                title={isPreviewCollapsed ? 'Show Stage' : 'Expand Edit Space'}
              >
                {isPreviewCollapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </button>
              <button
                type="button"
                className={`ui-pill ${showSafeGuides ? 'active' : ''}`}
                style={{ padding: '4px 7px', display: 'inline-flex', alignItems: 'center' }}
                onClick={onToggleSafeGuides}
                title="Toggle Broadcast Safe Guides"
              >
                <Grid3X3 size={12} />
              </button>
              <button
                type="button"
                className={`ui-pill ${isFullscreenPreview ? 'active' : ''}`}
                style={{ padding: '4px 7px', display: 'inline-flex', alignItems: 'center' }}
                onClick={() => {
                  setIsPreviewCollapsed(false);
                  setIsFullscreenPreview((v) => !v);
                }}
                title="Expand Preview"
              >
                <Maximize2 size={12} />
              </button>
              <button
                type="button"
                className="studio-pill-btn"
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => setShowTimelineModal(true)}
              >
                <TrendingUp size={12} /> Tracks
              </button>
            </div>

            <div className="timer-chip" style={{ fontSize: 14, color: '#374151', letterSpacing: '0.02em' }}>
              {renderFps > 0 && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: renderFps >= 25 ? '#166534' : '#9a3412',
                    background: renderFps >= 25 ? '#dcfce7' : '#ffedd5',
                    padding: '2px 6px',
                    borderRadius: 999,
                  }}
                >
                  {renderFps} FPS
                </span>
              )}
              <span>{formatTimecode(elapsedSeconds)}</span>
            </div>
          </div>

          {/* Video Scrubber when main video is loaded */}
          {!isPreviewCollapsed && !keyboardOpen && project.mainMedia.type === 'video' && videoDuration > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 2px' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#5d5155', minWidth: 34 }}>
                {formatClock(Math.floor(videoTime))}
              </span>
              <input
                type="range"
                min={0}
                max={videoDuration}
                step={0.1}
                value={videoTime}
                onChange={(e) => onSeekMainVideo(parseFloat(e.target.value))}
                style={{ margin: 0, flex: 1 }}
              />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#5d5155', minWidth: 34 }}>
                {formatClock(Math.floor(videoDuration))}
              </span>
            </div>
          )}

          {/* Two-Row Tool Pill Grid (Matching Screenshot 1: BG, VO, +Logo, Scroll, +L Band, Thumbnail, Change Frame, Ex, Sticker) */}
          <div className="studio-tool-grid">
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'bgm' ? 'active' : ''}`}
              onClick={() => openToolPanel('bgm')}
            >
              <Music size={13} /> BG
            </button>
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'voice' ? 'active' : ''}`}
              onClick={() => openToolPanel('voice')}
            >
              <Mic size={13} /> VO
            </button>
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'logo' ? 'active' : ''}`}
              onClick={() => openToolPanel('logo')}
            >
              +Logo
            </button>
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'scroll' ? 'active' : ''}`}
              onClick={() => openToolPanel('scroll')}
            >
              <MoveHorizontal size={13} /> Scroll
            </button>
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'lband' ? 'active' : ''}`}
              onClick={() => openToolPanel('lband')}
            >
              +L Band
            </button>
            <button
              type="button"
              className="studio-pill-btn"
              onClick={onTakeSnapshot}
              title="Download Thumbnail PNG"
            >
              <Download size={13} /> Thumbnail
            </button>
            <button
              type="button"
              className="studio-pill-btn"
              onClick={() => setStudioStep('step2')}
              title="Pick Template / Change Frame"
            >
              <RefreshCw size={13} /> Change Frame
            </button>
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'frame' ? 'active' : ''}`}
              onClick={() => openToolPanel('frame')}
              title="Watermark, Sequencer, Filters & Effects"
            >
              © Ex
            </button>
            <button
              type="button"
              className={`studio-pill-btn ${activePanel === 'sticker' ? 'active' : ''}`}
              onClick={() => openToolPanel('sticker')}
            >
              <Type size={13} /> Sticker
            </button>
          </div>

          {/* Floating Quick Size/Clear Action Strip when an element is selected */}
          {selectedTarget && !keyboardOpen && !isPreviewCollapsed && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                background: '#ffffff',
                border: '1px solid #e2cdd4',
                borderRadius: 9,
                padding: '4px 8px',
              }}
            >
              <span style={{ fontSize: 11.5, fontWeight: 800, color: '#7e2d40' }}>
                Selected: {selectedTarget.kind.replace('-', ' ')}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {(selectedTarget.kind === 'text-layer' ||
                  selectedTarget.kind === 'pip-media' ||
                  selectedTarget.kind === 'sticker-image') && (
                  <>
                    <button
                      type="button"
                      className="ui-pill"
                      style={{ minHeight: 26, padding: '2px 9px' }}
                      onClick={() => {
                        if (selectedTarget.kind === 'text-layer' && activeLayer) {
                          updateSelectedLayer({ fontSize: Math.max(18, activeLayer.fontSize - 4) });
                        } else if (selectedTarget.kind === 'pip-media') {
                          onChange((p) => ({
                            ...p,
                            pipMedia: { ...p.pipMedia, scale: Math.max(14, p.pipMedia.scale - 3) },
                          }));
                        } else if (selectedTarget.kind === 'sticker-image') {
                          onChange((p) => ({
                            ...p,
                            watermark: {
                              ...p.watermark,
                              imageScale: Math.max(6, p.watermark.imageScale - 2),
                            },
                          }));
                        }
                      }}
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      className="ui-pill"
                      style={{ minHeight: 26, padding: '2px 9px' }}
                      onClick={() => {
                        if (selectedTarget.kind === 'text-layer' && activeLayer) {
                          updateSelectedLayer({ fontSize: Math.min(110, activeLayer.fontSize + 4) });
                        } else if (selectedTarget.kind === 'pip-media') {
                          onChange((p) => ({
                            ...p,
                            pipMedia: { ...p.pipMedia, scale: Math.min(60, p.pipMedia.scale + 3) },
                          }));
                        } else if (selectedTarget.kind === 'sticker-image') {
                          onChange((p) => ({
                            ...p,
                            watermark: {
                              ...p.watermark,
                              imageScale: Math.min(45, p.watermark.imageScale + 2),
                            },
                          }));
                        }
                      }}
                    >
                      A+
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="ui-pill active"
                  style={{ minHeight: 26, padding: '2px 9px' }}
                  onClick={() => onSelectTarget(null)}
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Quick Zone Selector Pills */}
          <div className="zone-strip" style={{ alignItems: 'center' }}>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                color: '#6e6367',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                flexShrink: 0,
                marginRight: 2,
              }}
            >
              Layers:
            </span>
            {(
              [
                { label: 'Top Bar', target: { kind: 'top-bar' }, tool: 'sticker' as EditorTool },
                { label: 'Video', target: { kind: 'main-media' }, tool: 'sticker' as EditorTool },
                { label: 'Story Box', target: { kind: 'story-panel' }, tool: 'sticker' as EditorTool },
                { label: 'Headline', target: { kind: 'lower-headline' }, tool: 'sticker' as EditorTool },
                { label: 'Ticker', target: { kind: 'ticker' }, tool: 'scroll' as EditorTool },
                { label: 'Logo', target: { kind: 'logo' }, tool: 'logo' as EditorTool },
                { label: 'LIVE Pill', target: { kind: 'live-badge' }, tool: 'logo' as EditorTool },
                { label: 'Weather/Score', target: { kind: 'info-widget' }, tool: 'logo' as EditorTool },
              ] as { label: string; target: EditableTarget; tool: EditorTool }[]
            ).map((z) => {
              const isSel = selectedTarget?.kind === z.target.kind;
              return (
                <button
                  key={z.label}
                  type="button"
                  className={`ui-pill ${isSel ? 'active' : ''}`}
                  style={{ flexShrink: 0, fontSize: 11, padding: '4px 10px' }}
                  onClick={() => {
                    onSelectTarget(z.target);
                    setActiveTool(z.tool);
                    setActivePanel(z.tool);
                  }}
                >
                  {z.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right / Bottom Studio Controls: Quick Media Row + Clip List / Active Tool Inspector */}
        <section
          ref={controlsRef}
          className="editor-controls"
          onFocusCapture={(e) => {
            if (window.innerWidth < 900) {
              const tag = (e.target as HTMLElement)?.tagName;
              if (tag === 'INPUT' || tag === 'TEXTAREA') {
                const type = (e.target as HTMLInputElement).type;
                if (type !== 'range' && type !== 'checkbox' && type !== 'color') {
                  setKeyboardOpen(true);
                }
              }
            }
          }}
        >
          {/* Quick Media Action Row (Matching Screenshot 1: + Add Video | Quick pick file | Audio on) */}
          {!keyboardOpen && (
            <div className="studio-media-actions">
              <button
                type="button"
                className="studio-action-purple"
                onClick={() => mainFileInputRef.current?.click()}
              >
                <Plus size={14} /> Add Video
              </button>
              <button
                type="button"
                className="studio-action-purple"
                onClick={() => setShowQuickPickModal(true)}
              >
                <ListChecks size={14} /> Quick pick file
              </button>
              <button
                type="button"
                className={`studio-action-audio ${project.mainMedia.muted ? 'muted' : ''}`}
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    mainMedia: { ...p.mainMedia, muted: !p.mainMedia.muted },
                  }))
                }
              >
                {project.mainMedia.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                {project.mainMedia.muted ? 'Muted' : 'Audio on'}
              </button>
            </div>
          )}

          {!keyboardOpen && (
            <div className="zone-strip" style={{ marginBottom: 8 }}>
              <button
                type="button"
                className={`ui-pill ${selectedTarget?.kind === 'lower-headline' ? 'active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  onSelectTarget({ kind: 'lower-headline' });
                  setActiveTool('sticker');
                  setActivePanel('sticker');
                }}
              >
                Headline
              </button>
              <button
                type="button"
                className={`ui-pill ${selectedTarget?.kind === 'top-bar' ? 'active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  onSelectTarget({ kind: 'top-bar' });
                  setActiveTool('sticker');
                  setActivePanel('sticker');
                }}
              >
                Top Strip
              </button>
              <button
                type="button"
                className={`ui-pill ${selectedTarget?.kind === 'ticker' ? 'active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  onSelectTarget({ kind: 'ticker' });
                  setActiveTool('scroll');
                  setActivePanel('scroll');
                }}
              >
                Ticker Scroll
              </button>
              <button
                type="button"
                className={`ui-pill ${selectedTarget?.kind === 'logo' ? 'active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  onSelectTarget({ kind: 'logo' });
                  setActiveTool('logo');
                  setActivePanel('logo');
                }}
              >
                Channel Logo
              </button>
              <button
                type="button"
                className={`ui-pill ${activePanel === 'voice' ? 'active' : ''}`}
                style={{ flexShrink: 0 }}
                onClick={() => {
                  onSelectTarget(null);
                  setActiveTool('voice');
                  setActivePanel('voice');
                }}
              >
                Voice / TTS
              </button>
            </div>
          )}

          {(keyboardOpen || isPreviewCollapsed) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#f5f3ff',
                border: '1px solid #ddd6fe',
                borderRadius: 9,
                padding: '6px 10px',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, color: '#5b21b6' }}>
                Typing Mode (Preview Minimized)
              </span>
              <button
                type="button"
                className="maroon-pill-btn"
                style={{ padding: '4px 10px', fontSize: 11.5, background: '#6d28d9' }}
                onClick={() => {
                  (document.activeElement as HTMLElement | null)?.blur?.();
                  setKeyboardOpen(false);
                  setIsPreviewCollapsed(false);
                }}
              >
                Done • Show Preview
              </button>
            </div>
          )}

          {activePanel === 'clips' && !selectedTarget ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Easy 1-Screen Quick Broadcast Edit Card */}
              <div className="ui-card" style={{ marginBottom: 0 }}>
                <div className="ui-card-title">
                  <span>Quick Broadcast Edit</span>
                  <button
                    type="button"
                    className="ui-pill"
                    style={{ fontSize: 11, padding: '3px 9px', minHeight: 26 }}
                    onClick={() => {
                      onSelectTarget({ kind: 'ticker' });
                      setActiveTool('scroll');
                      setActivePanel('scroll');
                    }}
                  >
                    Edit Ticker →
                  </button>
                </div>
                <div className="ui-field">
                  <label>Breaking Headline (Bottom Bar)</label>
                  <input
                    type="text"
                    value={project.headline.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChange((p) => ({
                        ...p,
                        headline: { ...p.headline, title: val },
                        audio: { ...p.audio, ttsScript: val },
                      }));
                    }}
                  />
                </div>
                <div className="ui-grid-2">
                  <div className="ui-field" style={{ marginBottom: 0 }}>
                    <label>Badge Tag</label>
                    <input
                      type="text"
                      value={project.headline.badgeLabel}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          headline: { ...p.headline, badgeLabel: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="ui-field" style={{ marginBottom: 0 }}>
                    <label>Top Header Strip</label>
                    <input
                      type="text"
                      value={project.topBar.text}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          topBar: { ...p.topBar, text: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
                {(project.layoutVariant === 'right-story' ||
                  project.layoutVariant === 'right-story-pip' ||
                  project.layoutVariant === 'story-full' ||
                  Boolean(project.customZones?.storyPanel)) && (
                  <div className="ui-field" style={{ marginTop: 8, marginBottom: 0 }}>
                    <label>Right Story Summary Panel</label>
                    <textarea
                      rows={2}
                      value={project.headline.storyBody}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          headline: { ...p.headline, storyBody: e.target.value },
                        }))
                      }
                    />
                  </div>
                )}
              </div>

              {project.mainMedia.type === 'demo' &&
              !project.pipMedia.url &&
              !project.introOutro?.introMediaUrl &&
              !project.introOutro?.outroMediaUrl ? (
                <div className="studio-no-data-card">
                  <Inbox size={40} strokeWidth={1.3} color="#cbd5e1" style={{ marginBottom: 6 }} />
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                    Ready for Photo or Video
                  </div>
                  <p style={{ fontSize: 12, color: '#9ca3af', margin: '0 0 12px', maxWidth: 270 }}>
                    Tap <strong>+ Add Video</strong> above, or pick 2–8 photos for a slideshow.
                  </p>
                  <label className="studio-pill-btn" style={{ cursor: 'pointer', color: '#5b21b6', borderColor: '#c4b5fd' }}>
                    <ImageIcon size={13} /> + Multi-Photo Slideshow (2-8 Photos)
                    <input type="file" accept="image/*" multiple hidden onChange={handleSlideshowUpload} />
                  </label>
                </div>
              ) : (
                <div className="ui-card" style={{ marginBottom: 0 }}>
                  <div className="ui-card-title">
                    <span>Media Clip ({project.mainMedia.type.toUpperCase()})</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="ui-btn primary"
                        style={{ minHeight: 28, padding: '4px 10px', fontSize: 11.5 }}
                        onClick={() => mainFileInputRef.current?.click()}
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        className="ui-btn"
                        style={{ minHeight: 28, padding: '4px 9px', fontSize: 11.5 }}
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            mainMedia: { ...p.mainMedia, type: 'demo', url: null, slideshowUrls: [], name: 'Blank Studio Scene' },
                          }))
                        }
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8, color: 'var(--muted)' }}>
                    {project.mainMedia.name}
                  </div>
                  <div className="ui-pill-row" style={{ marginBottom: 8 }}>
                    {(['cover', 'contain', 'blur-bg'] as MediaFitMode[]).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        className={`ui-pill ${project.mainMedia.fitMode === fit ? 'active' : ''}`}
                        onClick={() =>
                          onChange((p) => ({ ...p, mainMedia: { ...p.mainMedia, fitMode: fit } }))
                        }
                      >
                        {fit === 'blur-bg' ? 'Blur Backdrop' : fit.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  {project.mainMedia.type === 'video' && (
                    <div className="ui-field" style={{ marginBottom: 0 }}>
                      <label>Playback Speed: {project.mainMedia.playbackRate ?? 1}x</label>
                      <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.25}
                        value={project.mainMedia.playbackRate ?? 1}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            mainMedia: { ...p.mainMedia, playbackRate: parseFloat(e.target.value) },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="tool-inspector-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: '#f5f3ff',
                      color: '#6d28d9',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {currentToolMeta?.icon ?? <Pencil size={15} />}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)' }}>
                      {currentToolMeta?.title ?? 'Inspector'}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                      Tap any ✎ badge or layer to edit directly
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="ui-pill"
                  style={{ fontSize: 11, padding: '3px 9px', minHeight: 0, flexShrink: 0 }}
                  onClick={() => {
                    onSelectTarget(null);
                    setActivePanel('clips');
                  }}
                >
                  Clips View
                </button>
              </div>

              {renderSelectedInspector()}

          {activeTool === 'sticker' && (
            <>
              {/* Formatting Toolbar */}
              <div className="fmt-toolbar">
                <select
                  className="fmt-chip"
                  value={activeLayer?.fontFamily ?? fmtFont}
                  onChange={(e) => {
                    const f = e.target.value;
                    setFmtFont(f as TextLayer['fontFamily']);
                    updateSelectedLayer({ fontFamily: f });
                  }}
                >
                  <option value="Inter">Inter / Sans (Global)</option>
                  <option value="Oswald">Oswald Bold (TV Studio)</option>
                  <option value="Noto Sans Devanagari">हिन्दी / मराठी (Devanagari)</option>
                  <option value="Noto Sans Gujarati">ગુજરાતી (Gujarati)</option>
                  <option value="Noto Sans Gurmukhi">ਪੰਜਾਬੀ (Gurmukhi)</option>
                  <option value="Noto Sans Bengali">বাংলা (Bengali)</option>
                  <option value="Noto Sans Tamil">தமிழ் (Tamil)</option>
                  <option value="Noto Sans Telugu">తెలుగు (Telugu)</option>
                  <option value="Noto Sans Kannada">ಕನ್ನಡ (Kannada)</option>
                  <option value="Noto Sans Malayalam">മലയാളം (Malayalam)</option>
                </select>

                <button
                  type="button"
                  className="fmt-chip"
                  onClick={() => {
                    const next = Math.max(18, (activeLayer?.fontSize ?? fmtSize) - 4);
                    setFmtSize(next);
                    updateSelectedLayer({ fontSize: next });
                  }}
                >
                  -
                </button>
                <span className="fmt-chip" style={{ minWidth: 36, justifyContent: 'center' }}>
                  {activeLayer?.fontSize ?? fmtSize}
                </span>
                <button
                  type="button"
                  className="fmt-chip"
                  onClick={() => {
                    const next = Math.min(110, (activeLayer?.fontSize ?? fmtSize) + 4);
                    setFmtSize(next);
                    updateSelectedLayer({ fontSize: next });
                  }}
                >
                  +
                </button>

                <input
                  type="color"
                  title="Text Color"
                  value={activeLayer?.color ?? fmtColor}
                  onChange={(e) => {
                    setFmtColor(e.target.value);
                    updateSelectedLayer({ color: e.target.value });
                  }}
                  style={{
                    width: 32,
                    height: 32,
                    padding: 2,
                    borderRadius: 7,
                    border: '1px solid #d9ced2',
                    flexShrink: 0,
                  }}
                />

                <button
                  type="button"
                  className={`fmt-chip ${(activeLayer?.bold ?? fmtBold) ? 'active' : ''}`}
                  onClick={() => {
                    const b = !(activeLayer?.bold ?? fmtBold);
                    setFmtBold(b);
                    updateSelectedLayer({ bold: b });
                  }}
                >
                  B
                </button>

                <button
                  type="button"
                  className={`fmt-chip ${(activeLayer?.italic ?? fmtItalic) ? 'active' : ''}`}
                  onClick={() => {
                    const it = !(activeLayer?.italic ?? fmtItalic);
                    setFmtItalic(it);
                    updateSelectedLayer({ italic: it });
                  }}
                >
                  <i>I</i>
                </button>

                <button
                  type="button"
                  className="fmt-chip"
                  onClick={() => {
                    const curr = activeLayer?.align ?? fmtAlign;
                    const next = curr === 'left' ? 'center' : curr === 'center' ? 'right' : 'left';
                    setFmtAlign(next);
                    updateSelectedLayer({ align: next });
                  }}
                >
                  {(activeLayer?.align ?? fmtAlign) === 'left' ? (
                    <AlignLeft size={14} />
                  ) : (activeLayer?.align ?? fmtAlign) === 'right' ? (
                    <AlignRight size={14} />
                  ) : (
                    <AlignCenter size={14} />
                  )}
                </button>

                <button
                  type="button"
                  className={`fmt-chip ${showLayerPosControls ? 'active' : ''}`}
                  onClick={() => setShowLayerPosControls((v) => !v)}
                  title="Text Background & Position"
                >
                  <SlidersHorizontal size={14} />
                </button>
              </div>

              {/* Type or Paste Text + Add */}
              <div className="text-add-row">
                <textarea
                  rows={2}
                  className="text-add-input"
                  placeholder="Type or Paste Text"
                  value={activeLayer ? activeLayer.text : draftText}
                  onChange={(e) => {
                    if (activeLayer) {
                      updateSelectedLayer({ text: e.target.value });
                    } else {
                      setDraftText(e.target.value);
                    }
                  }}
                />
                <button
                  type="button"
                  className="add-dark-btn"
                  onClick={() => {
                    if (activeLayer) {
                      onSelectTarget(null);
                    } else {
                      handleAddTextLayer();
                    }
                  }}
                >
                  {activeLayer ? <Save size={17} /> : <Plus size={18} />}
                  <span>{activeLayer ? 'Done' : 'Add'}</span>
                </button>
              </div>

              {/* Sub-tabs: Text (N) | Recent (N) | Stock */}
              <div className="subtab-row">
                <button
                  type="button"
                  className={`subtab-btn ${textSubTab === 'text' ? 'active' : ''}`}
                  onClick={() => setTextSubTab('text')}
                >
                  Text ({project.textLayers.length})
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${textSubTab === 'recent' ? 'active' : ''}`}
                  onClick={() => setTextSubTab('recent')}
                >
                  Recent ({recentTexts.length})
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${textSubTab === 'stock' ? 'active' : ''}`}
                  onClick={() => setTextSubTab('stock')}
                >
                  Stock
                </button>
              </div>

              {showLayerPosControls && activeLayer && (
                <div className="ui-card">
                  <div className="ui-card-title">
                    <span>Selected Text Box (Drag on Preview)</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="ui-btn"
                        style={{ padding: '5px 8px', fontSize: 11.5 }}
                        onClick={() => {
                          const clone: TextLayer = {
                            ...activeLayer,
                            id: `txt-${Date.now()}`,
                            y: Math.min(88, activeLayer.y + 8),
                          };
                          onChange((p) => ({ ...p, textLayers: [...p.textLayers, clone] }));
                          onSelectTarget({ kind: 'text-layer', id: clone.id });
                        }}
                      >
                        <Copy size={12} /> Copy
                      </button>
                      <button
                        type="button"
                        className="ui-btn"
                        style={{ padding: '5px 8px', fontSize: 11.5 }}
                        onClick={() => {
                          onChange((p) => ({
                            ...p,
                            textLayers: p.textLayers.filter((l) => l.id !== activeLayer.id),
                          }));
                          onSelectTarget(null);
                        }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                  <div className="ui-pill-row" style={{ marginBottom: 8 }}>
                    <button
                      type="button"
                      className="ui-pill"
                      onClick={() => updateSelectedLayer({ x: 50 })}
                    >
                      Center X
                    </button>
                    <button
                      type="button"
                      className="ui-pill"
                      onClick={() => updateSelectedLayer({ y: 50 })}
                    >
                      Center Y
                    </button>
                  </div>
                  <div className="ui-grid-2">
                    <div className="ui-field">
                      <label>X ({activeLayer.x}%)</label>
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={activeLayer.x}
                        onChange={(e) => updateSelectedLayer({ x: parseInt(e.target.value, 10) })}
                      />
                    </div>
                    <div className="ui-field">
                      <label>Y ({activeLayer.y}%)</label>
                      <input
                        type="range"
                        min={8}
                        max={90}
                        value={activeLayer.y}
                        onChange={(e) => updateSelectedLayer({ y: parseInt(e.target.value, 10) })}
                      />
                    </div>
                  </div>
                  <div className="ui-grid-2">
                    <div className="ui-field">
                      <label>Box Background</label>
                      <input
                        type="color"
                        value={
                          activeLayer.bgColor === 'transparent' ? '#7e2d40' : activeLayer.bgColor
                        }
                        onChange={(e) => {
                          setFmtBgColor(e.target.value);
                          setFmtTransparentBg(false);
                          updateSelectedLayer({ bgColor: e.target.value });
                        }}
                      />
                    </div>
                    <div className="ui-field">
                      <label>Transparent Bg</label>
                      <button
                        type="button"
                        className={`ui-btn ${activeLayer.bgColor === 'transparent' ? 'primary' : ''}`}
                        onClick={() => {
                          const next = activeLayer.bgColor !== 'transparent';
                          setFmtTransparentBg(next);
                          updateSelectedLayer({ bgColor: next ? 'transparent' : fmtBgColor });
                        }}
                      >
                        {activeLayer.bgColor === 'transparent' ? 'Transparent ON' : 'Solid Box'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {textSubTab === 'text' && (
                <>
                  <div className="ui-card">
                    <div className="ui-card-title">
                      <span>All Broadcast Text & Watermark</span>
                    </div>
                    <div className="ui-grid-2">
                      <div className="ui-field">
                        <label>Top Header Strip</label>
                        <input
                          type="text"
                          value={project.topBar.text}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              topBar: { ...p.topBar, text: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="ui-field">
                        <label>Lower-Third Badge</label>
                        <input
                          type="text"
                          value={project.headline.badgeLabel}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              headline: { ...p.headline, badgeLabel: e.target.value },
                            }))
                          }
                        />
                      </div>
                    </div>
                    <div className="ui-field">
                      <label>Bottom Breaking Headline</label>
                      <input
                        type="text"
                        value={project.headline.title}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            headline: { ...p.headline, title: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="ui-grid-2">
                      <div className="ui-field">
                        <label>Watermark Handle</label>
                        <input
                          type="text"
                          placeholder="@YourChannel"
                          value={project.watermark.customText}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              watermark: { ...p.watermark, customText: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="ui-field">
                        <label>Watermark Opacity ({Math.round(project.watermark.opacity * 100)}%)</label>
                        <input
                          type="range"
                          min={0.2}
                          max={1}
                          step={0.05}
                          value={project.watermark.opacity}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              watermark: { ...p.watermark, opacity: parseFloat(e.target.value) },
                            }))
                          }
                        />
                      </div>
                    </div>
                    <div className="ui-field" style={{ marginBottom: 8 }}>
                      <label>Sticker Stamp</label>
                      <div className="ui-pill-row">
                        {WATERMARK_BADGES.map((b) => (
                          <button
                            key={b || 'none'}
                            type="button"
                            className={`ui-pill ${project.watermark.badge === b ? 'active' : ''}`}
                            onClick={() =>
                              onChange((p) => ({ ...p, watermark: { ...p.watermark, badge: b } }))
                            }
                          >
                            {b || 'None'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <label className="ui-btn" style={{ cursor: 'pointer' }}>
                        <ImageIcon size={14} /> Upload Sticker / QR PNG
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            onChange((p) => ({
                              ...p,
                              watermark: { ...p.watermark, imageUrl: URL.createObjectURL(f) },
                            }));
                            onSelectTarget({ kind: 'sticker-image' });
                          }}
                        />
                      </label>
                      {project.watermark.imageUrl && (
                        <button
                          type="button"
                          className="ui-btn"
                          onClick={() => onSelectTarget({ kind: 'sticker-image' })}
                        >
                          Edit Sticker
                        </button>
                      )}
                    </div>
                  </div>

                  {project.textLayers.map((layer) => (
                    <div
                      key={layer.id}
                      className="ui-card"
                      style={{
                        borderColor: selectedLayerId === layer.id ? '#7e2d40' : undefined,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                      onClick={() => {
                        onSelectTarget({ kind: 'text-layer', id: layer.id });
                        setShowLayerPosControls(true);
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                        {layer.text}
                      </span>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onChange((p) => ({
                            ...p,
                            textLayers: p.textLayers.filter((l) => l.id !== layer.id),
                          }));
                          if (selectedLayerId === layer.id) onSelectTarget(null);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </>
              )}

              {textSubTab === 'recent' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {recentTexts.map((rt) => (
                    <div
                      key={rt}
                      className="ui-card"
                      style={{
                        marginBottom: 0,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{rt}</span>
                      <button
                        type="button"
                        className="maroon-pill-btn"
                        onClick={() => handleAddTextLayer(rt)}
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {textSubTab === 'stock' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="zone-strip" style={{ marginBottom: 2 }}>
                    {ALL_LANGUAGE_CODES.map((code) => (
                      <button
                        key={code}
                        type="button"
                        className={`ui-pill ${sampleLangTab === code ? 'active' : ''}`}
                        style={{ flexShrink: 0 }}
                        onClick={() => setSampleLangTab(code)}
                      >
                        {LANGUAGE_PACKS[code].nativeName}
                      </button>
                    ))}
                  </div>
                  {(LANGUAGE_PACKS[sampleLangTab]?.sampleLines ?? STOCK_NEWS_LINES).map((line) => (
                    <div
                      key={line}
                      className="ui-card"
                      style={{
                        marginBottom: 0,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{line}</span>
                      <button
                        type="button"
                        className="maroon-pill-btn"
                        onClick={() => {
                          const lp = LANGUAGE_PACKS[sampleLangTab] || LANGUAGE_PACKS.en;
                          onChange((p) => ({
                            ...p,
                            headline: {
                              ...p.headline,
                              title: line,
                              badgeLabel: lp.breakingBadge,
                              fontFamily: lp.fontFamily,
                            },
                            ticker: { ...p.ticker, text: `${line} • ${lp.tickerSuffix}` },
                            audio: { ...p.audio, ttsLang: lp.ttsLang, ttsScript: line },
                          }));
                        }}
                      >
                        Apply
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTool === 'bgm' && (
            <>
            <div className="ui-card">
              <div className="ui-card-title">
                <span>Background Music (BGM)</span>
              </div>
              <div className="ui-pill-row" style={{ marginBottom: 10 }}>
                {(
                  [
                    { id: 'none', label: 'Muted' },
                    { id: 'builtin-breaking', label: 'Breaking Pulse' },
                    { id: 'builtin-studio', label: 'Studio Bed' },
                    { id: 'custom', label: 'Custom MP3' },
                  ] as { id: BgmType; label: string }[]
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`ui-pill ${project.audio.bgmType === b.id ? 'active' : ''}`}
                    onClick={() =>
                      onChange((p) => ({ ...p, audio: { ...p.audio, bgmType: b.id } }))
                    }
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <label className="ui-btn" style={{ cursor: 'pointer', marginBottom: 10 }}>
                <Music size={14} /> Upload Custom Audio
                <input
                  type="file"
                  accept="audio/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    onChange((p) => ({
                      ...p,
                      audio: {
                        ...p.audio,
                        bgmType: 'custom',
                        bgmUrl: URL.createObjectURL(f),
                        bgmName: f.name,
                      },
                    }));
                  }}
                />
              </label>

              <div className="ui-field" style={{ marginBottom: 0 }}>
                <label>BGM Volume ({Math.round(project.audio.bgmVolume * 100)}%)</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={project.audio.bgmVolume}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      audio: { ...p.audio, bgmVolume: parseFloat(e.target.value) },
                    }))
                  }
                />
              </div>
            </div>

            <div className="ui-card">
              <div className="ui-card-title">
                <span>Broadcast Sound Effects (SFX Pad)</span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ui-btn primary"
                  onClick={() => onPlaySfx('breaking')}
                >
                  Breaking Sting
                </button>
                <button type="button" className="ui-btn" onClick={() => onPlaySfx('alert')}>
                  Alert Beep
                </button>
                <button type="button" className="ui-btn" onClick={() => onPlaySfx('whoosh')}>
                  Swoosh Transition
                </button>
              </div>
            </div>
            </>
          )}

          {activeTool === 'voice' && (
            <>
              <div className="ui-card">
                <div className="ui-card-title">
                  <span>Voice-Over (Record Mic or Upload Audio)</span>
                  {isRecordingVo && <span style={{ color: '#dc2626' }}>REC {voSeconds}s</span>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {!isRecordingVo ? (
                    <button type="button" className="ui-btn primary" onClick={startVoRecord}>
                      <Mic size={14} /> Record Mic
                    </button>
                  ) : (
                    <button type="button" className="ui-btn primary" onClick={stopVoRecord}>
                      <Square size={14} /> Stop ({voSeconds}s)
                    </button>
                  )}
                  <label className="ui-btn" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> Upload Custom Audio
                    <input
                      type="file"
                      accept="audio/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = URL.createObjectURL(f);
                        onChange((p) => ({
                          ...p,
                          audio: {
                            ...p.audio,
                            voiceOverUrl: url,
                            voiceOverName: f.name,
                          },
                        }));
                      }}
                    />
                  </label>
                  {project.audio.voiceOverUrl && (
                    <button
                      type="button"
                      className="ui-btn"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          audio: { ...p.audio, voiceOverUrl: null, voiceOverName: '' },
                        }))
                      }
                    >
                      <Trash2 size={14} /> Clear
                    </button>
                  )}
                </div>
                {voError && (
                  <p style={{ color: '#b91c1c', fontSize: 12, margin: '8px 0 0' }}>{voError}</p>
                )}
                {project.audio.voiceOverUrl && (
                  <div style={{ marginTop: 10 }}>
                    {project.audio.voiceOverName && (
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#6e6367', marginBottom: 4 }}>
                        Track: {project.audio.voiceOverName}
                      </div>
                    )}
                    <audio
                      controls
                      src={project.audio.voiceOverUrl}
                      style={{ width: '100%', height: 36 }}
                    />
                    <div className="ui-field" style={{ marginTop: 8, marginBottom: 0 }}>
                      <label>Voice-Over Volume ({Math.round(project.audio.voiceOverVolume * 100)}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={1.5}
                        step={0.05}
                        value={project.audio.voiceOverVolume}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            audio: { ...p.audio, voiceOverVolume: parseFloat(e.target.value) },
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="ui-card">
                <div className="ui-card-title">
                  <span>AI Anchor Text-to-Speech (TTS)</span>
                  <button
                    type="button"
                    className="ui-btn"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        audio: { ...p.audio, ttsScript: p.headline.title },
                      }))
                    }
                  >
                    Use Headline
                  </button>
                </div>
                <div className="ui-field">
                  <textarea
                    rows={2}
                    value={project.audio.ttsScript}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        audio: { ...p.audio, ttsScript: e.target.value },
                      }))
                    }
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <select
                    value={project.audio.ttsLang}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        audio: { ...p.audio, ttsLang: e.target.value },
                      }))
                    }
                    style={{
                      border: '1px solid #dcd0d4',
                      borderRadius: 8,
                      padding: '7px 10px',
                      background: '#fff',
                    }}
                  >
                    <option value="en-IN">English (India)</option>
                    <option value="hi-IN">हिन्दी Hindi (hi-IN)</option>
                    <option value="gu-IN">ગુજરાતી Gujarati (gu-IN)</option>
                    <option value="mr-IN">मराठी Marathi (mr-IN)</option>
                    <option value="pa-IN">ਪੰਜਾਬੀ Punjabi (pa-IN)</option>
                    <option value="bn-IN">বাংলা Bengali (bn-IN)</option>
                    <option value="ta-IN">தமிழ் Tamil (ta-IN)</option>
                    <option value="te-IN">తెలుగు Telugu (te-IN)</option>
                    <option value="kn-IN">ಕನ್ನಡ Kannada (kn-IN)</option>
                    <option value="ml-IN">മലയാളം Malayalam (ml-IN)</option>
                    <option value="en-US">English (US)</option>
                  </select>
                  <button type="button" className="ui-btn primary" onClick={toggleTts}>
                    {ttsSpeaking ? <Square size={14} /> : <Volume2 size={14} />}
                    {ttsSpeaking ? 'Stop' : 'Speak'}
                  </button>
                  <button
                    type="button"
                    className={`ui-btn ${teleprompterRunning ? 'primary' : ''}`}
                    onClick={() => setTeleprompterRunning((v) => !v)}
                  >
                    {teleprompterRunning ? 'Pause Prompter' : 'Auto Teleprompter'}
                  </button>
                </div>

                {/* Scrolling Teleprompter Box */}
                <div
                  ref={teleprompterRef}
                  style={{
                    marginTop: 10,
                    height: 86,
                    overflowY: 'auto',
                    background: '#111827',
                    color: '#f8fafc',
                    borderRadius: 9,
                    padding: '10px 12px',
                    fontSize: 16,
                    fontWeight: 700,
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ paddingBottom: 48 }}>
                    {project.audio.ttsScript || project.headline.title}
                  </div>
                </div>
                <div className="ui-field" style={{ marginTop: 6, marginBottom: 0 }}>
                  <label>Teleprompter Scroll Speed ({teleprompterSpeed})</label>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    value={teleprompterSpeed}
                    onChange={(e) => setTeleprompterSpeed(parseInt(e.target.value, 10))}
                  />
                </div>
              </div>
            </>
          )}

          {activeTool === 'logo' && (
            <div className="ui-card">
              <div className="ui-card-title">
                <span>Channel Logo & Live Badge</span>
              </div>
              <div className="ui-grid-2">
                <div className="ui-field">
                  <label>Channel Name</label>
                  <input
                    type="text"
                    value={project.channel.name}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, channel: { ...p.channel, name: e.target.value } }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Location / Reporter Tag</label>
                  <input
                    type="text"
                    value={project.channel.location}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        channel: { ...p.channel, location: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="ui-grid-2">
                <div className="ui-field">
                  <label>Live Pill Text</label>
                  <input
                    type="text"
                    value={project.channel.badgeText}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        channel: { ...p.channel, badgeText: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Logo Position</label>
                  <select
                    value={project.channel.logoPosition}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        channel: {
                          ...p.channel,
                          logoPosition: e.target.value as 'top-left' | 'top-right',
                        },
                      }))
                    }
                  >
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
              </div>

              <div className="ui-grid-2">
                <div className="ui-field">
                  <label>Logo Box Bg</label>
                  <input
                    type="color"
                    value={project.channel.logoBg}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        channel: { ...p.channel, logoBg: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Live Pill Bg</label>
                  <input
                    type="color"
                    value={project.channel.badgeBg}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        channel: { ...p.channel, badgeBg: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <label className="ui-btn primary" style={{ cursor: 'pointer' }}>
                  <ImageIcon size={14} /> Upload Channel Logo
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      onChange((p) => ({
                        ...p,
                        channel: { ...p.channel, logoUrl: URL.createObjectURL(f) },
                      }));
                    }}
                  />
                </label>
                {project.channel.logoUrl && (
                  <button
                    type="button"
                    className="ui-btn"
                    onClick={() =>
                      onChange((p) => ({ ...p, channel: { ...p.channel, logoUrl: null } }))
                    }
                  >
                    Remove Logo
                  </button>
                )}
                <button type="button" className="ui-btn" onClick={onSaveBrandDefaults}>
                  <Save size={14} /> Save as Default Branding
                </button>
              </div>
            </div>
          )}

          {activeTool === 'scroll' && (
            <div className="ui-card">
              <div className="ui-card-title">
                <span>Scrolling News Ticker</span>
                <input
                  type="checkbox"
                  checked={project.ticker.enabled}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      ticker: { ...p.ticker, enabled: e.target.checked },
                    }))
                  }
                />
              </div>
              <div className="ui-field">
                <label>Scrolling Text</label>
                <textarea
                  rows={2}
                  value={project.ticker.text}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, ticker: { ...p.ticker, text: e.target.value } }))
                  }
                />
              </div>
              <div className="ui-grid-2">
                <div className="ui-field">
                  <label>Flash Tag (Left Pill)</label>
                  <input
                    type="text"
                    value={project.ticker.labelText}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        ticker: { ...p.ticker, labelText: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Speed ({project.ticker.speed} px/s)</label>
                  <input
                    type="range"
                    min={40}
                    max={220}
                    value={project.ticker.speed}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        ticker: { ...p.ticker, speed: parseInt(e.target.value, 10) },
                      }))
                    }
                  />
                </div>
              </div>
              <div className="ui-grid-colors">
                <div className="ui-field">
                  <label>Ticker Bg</label>
                  <input
                    type="color"
                    value={project.ticker.bgColor}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        ticker: { ...p.ticker, bgColor: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Text</label>
                  <input
                    type="color"
                    value={project.ticker.textColor}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        ticker: { ...p.ticker, textColor: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Tag Bg</label>
                  <input
                    type="color"
                    value={project.ticker.labelBg}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        ticker: { ...p.ticker, labelBg: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ui-field">
                  <label>Tag Txt</label>
                  <input
                    type="color"
                    value={project.ticker.labelTextColor}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        ticker: { ...p.ticker, labelTextColor: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {activeTool === 'lband' && (
            <>
              <div className="ui-card">
                <div className="ui-card-title">
                  <span>L-Band & Story Box</span>
                  <input
                    type="checkbox"
                    checked={project.lBand.enabled}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        lBand: { ...p.lBand, enabled: e.target.checked },
                      }))
                    }
                  />
                </div>
                {project.lBand.enabled && (
                  <>
                    <div className="ui-grid-2">
                      <div className="ui-field">
                        <label>Title</label>
                        <input
                          type="text"
                          value={project.lBand.title}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              lBand: { ...p.lBand, title: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="ui-field">
                        <label>Side</label>
                        <select
                          value={project.lBand.side}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              lBand: { ...p.lBand, side: e.target.value as 'left' | 'right' },
                            }))
                          }
                        >
                          <option value="left">Left L-Band</option>
                          <option value="right">Right L-Band</option>
                        </select>
                      </div>
                    </div>
                    <div className="ui-field">
                      <label>L-Band Points (one per line)</label>
                      <textarea
                        rows={3}
                        value={project.lBand.items.join('\n')}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            lBand: { ...p.lBand, items: e.target.value.split('\n') },
                          }))
                        }
                      />
                    </div>
                  </>
                )}

                <div className="ui-field" style={{ marginBottom: 0 }}>
                  <label>Story Box Paragraph</label>
                  <textarea
                    rows={3}
                    value={project.headline.storyBody}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        headline: { ...p.headline, storyBody: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="ui-card">
                <div className="ui-card-title">
                  <span>Anchor PiP & Chroma Key (Green Screen)</span>
                  <input
                    type="checkbox"
                    checked={project.pipMedia.enabled}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        pipMedia: { ...p.pipMedia, enabled: e.target.checked },
                      }))
                    }
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  <label className="ui-btn" style={{ cursor: 'pointer' }}>
                    <Video size={14} /> Upload Anchor Clip
                    <input type="file" accept="video/*,image/*" hidden onChange={handlePipUpload} />
                  </label>
                  {!cameraActive ? (
                    <button type="button" className="ui-btn primary" onClick={onStartCamera}>
                      <Camera size={14} /> Live Camera
                    </button>
                  ) : (
                    <button type="button" className="ui-btn" onClick={onStopCamera}>
                      Stop Camera
                    </button>
                  )}
                </div>

                {project.pipMedia.enabled && (
                  <>
                    <div className="ui-pill-row" style={{ marginBottom: 8 }}>
                      {(
                        [
                          'bottom-left',
                          'bottom-right',
                          'top-right',
                          'split-left',
                          'custom',
                        ] as PipPosition[]
                      ).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          className={`ui-pill ${project.pipMedia.position === pos ? 'active' : ''}`}
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              pipMedia: { ...p.pipMedia, position: pos },
                            }))
                          }
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                    <div className="ui-field">
                      <label>Anchor Size ({project.pipMedia.scale}%)</label>
                      <input
                        type="range"
                        min={14}
                        max={60}
                        value={project.pipMedia.scale}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            pipMedia: { ...p.pipMedia, scale: parseInt(e.target.value, 10) },
                          }))
                        }
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 700, display: 'flex', gap: 5 }}>
                        <Wand2 size={14} color="#16a34a" /> Chroma Key Green Screen
                      </span>
                      <input
                        type="checkbox"
                        checked={project.pipMedia.chromaKey.enabled}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            pipMedia: {
                              ...p.pipMedia,
                              chromaKey: { ...p.pipMedia.chromaKey, enabled: e.target.checked },
                            },
                          }))
                        }
                      />
                    </div>
                    {project.pipMedia.chromaKey.enabled && (
                      <div className="ui-grid-2">
                        <div className="ui-field">
                          <label>Key Color</label>
                          <input
                            type="color"
                            value={project.pipMedia.chromaKey.color}
                            onChange={(e) =>
                              onChange((p) => ({
                                ...p,
                                pipMedia: {
                                  ...p.pipMedia,
                                  chromaKey: { ...p.pipMedia.chromaKey, color: e.target.value },
                                },
                              }))
                            }
                          />
                        </div>
                        <div className="ui-field">
                          <label>Similarity ({project.pipMedia.chromaKey.similarity})</label>
                          <input
                            type="range"
                            min={10}
                            max={90}
                            value={project.pipMedia.chromaKey.similarity}
                            onChange={(e) =>
                              onChange((p) => ({
                                ...p,
                                pipMedia: {
                                  ...p.pipMedia,
                                  chromaKey: {
                                    ...p.pipMedia.chromaKey,
                                    similarity: parseInt(e.target.value, 10),
                                  },
                                },
                              }))
                            }
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          {activeTool === 'frame' && (
            <>
              <div className="ui-card">
                <div className="ui-card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Palette size={15} color="#7e2d40" /> 1-Tap Channel Color Themes
                  </span>
                </div>
                <div className="ui-pill-row">
                  {COLOR_THEMES.map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      className="ui-pill"
                      style={{
                        background: ct.accent,
                        color: '#ffffff',
                        borderColor: ct.accent,
                      }}
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          topBar: { ...p.topBar, bgColor: ct.accent },
                          headline: {
                            ...p.headline,
                            badgeBg: ct.accent,
                            bannerBg: ct.bannerBg,
                            textColor: ct.bannerBg === '#facc15' || ct.bannerBg === '#f8fafc' ? '#090d16' : '#ffffff',
                            storyBgTop: ct.storyTop,
                            storyBgBottom: ct.storyBottom,
                            captionBg: ct.accent,
                          },
                          ticker: {
                            ...p.ticker,
                            bgColor: ct.tickerBg,
                            textColor: ct.tickerText,
                            labelBg: ct.accent,
                          },
                        }))
                      }
                    >
                      {ct.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Video Intro & Outro Studio */}
              <div className="ui-card">
                <div className="ui-card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Video size={15} color="#881d38" /> Video Intro & Outro Cards
                  </span>
                </div>

                {/* Intro Section */}
                <div
                  style={{
                    background: '#faf5f7',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800 }}>Enable Intro</span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {project.introOutro?.introEnabled && onPreviewPhase && (
                        <button
                          type="button"
                          className="ui-pill active"
                          onClick={() => onPreviewPhase('intro')}
                        >
                          Preview Intro
                        </button>
                      )}
                      <input
                        type="checkbox"
                        checked={Boolean(project.introOutro?.introEnabled)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          onChange((p) => ({
                            ...p,
                            introOutro: {
                              ...(p.introOutro ?? {
                                introEnabled: false,
                                introDurationSec: 2.5,
                                introTitle: p.headline.badgeLabel || 'BREAKING NEWS',
                                introSubtitle: 'LIVE EXCLUSIVE REPORT',
                                introMediaUrl: null,
                                introMediaType: 'card',
                                outroEnabled: false,
                                outroDurationSec: 3,
                                outroTitle: 'THANKS FOR WATCHING',
                                outroSubtitle: 'LIKE • SHARE • SUBSCRIBE',
                                outroMediaUrl: null,
                                outroMediaType: 'card',
                              }),
                              introEnabled: checked,
                            },
                          }));
                        }}
                      />
                    </div>
                  </div>
                  {project.introOutro?.introEnabled && (
                    <>
                      <div className="ui-grid-2">
                        <div className="ui-field">
                          <label>Intro Headline</label>
                          <input
                            type="text"
                            value={project.introOutro.introTitle}
                            onChange={(e) =>
                              onChange((p) => ({
                                ...p,
                                introOutro: { ...p.introOutro!, introTitle: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="ui-field">
                          <label>Intro Duration</label>
                          <select
                            value={project.introOutro.introDurationSec}
                            onChange={(e) =>
                              onChange((p) => ({
                                ...p,
                                introOutro: {
                                  ...p.introOutro!,
                                  introDurationSec: parseFloat(e.target.value) || 2.5,
                                },
                              }))
                            }
                          >
                            <option value={1.5}>1.5s</option>
                            <option value={2.5}>2.5s</option>
                            <option value={3.5}>3.5s</option>
                            <option value={5}>5s</option>
                          </select>
                        </div>
                      </div>
                      <div className="ui-field">
                        <label>Intro Subtitle</label>
                        <input
                          type="text"
                          value={project.introOutro.introSubtitle}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              introOutro: { ...p.introOutro!, introSubtitle: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <label className="ui-btn" style={{ cursor: 'pointer', minHeight: 32, padding: '5px 10px', fontSize: 12 }}>
                          <Upload size={13} /> Upload Intro Photo/Video
                          <input
                            type="file"
                            accept="video/*,image/*"
                            hidden
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const isVid = f.type.startsWith('video/');
                              onChange((p) => ({
                                ...p,
                                introOutro: {
                                  ...p.introOutro!,
                                  introMediaUrl: URL.createObjectURL(f),
                                  introMediaType: isVid ? 'video' : 'image',
                                },
                              }));
                            }}
                          />
                        </label>
                        {project.introOutro.introMediaUrl && (
                          <button
                            type="button"
                            className="ui-pill"
                            onClick={() =>
                              onChange((p) => ({
                                ...p,
                                introOutro: {
                                  ...p.introOutro!,
                                  introMediaUrl: null,
                                  introMediaType: 'card',
                                },
                              }))
                            }
                          >
                            Use Card
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Outro Section */}
                <div
                  style={{
                    background: '#faf5f7',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800 }}>Enable Outro (End Card)</span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {project.introOutro?.outroEnabled && onPreviewPhase && (
                        <button
                          type="button"
                          className="ui-pill active"
                          onClick={() => onPreviewPhase('outro')}
                        >
                          Preview Outro
                        </button>
                      )}
                      <input
                        type="checkbox"
                        checked={Boolean(project.introOutro?.outroEnabled)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          onChange((p) => ({
                            ...p,
                            introOutro: {
                              ...(p.introOutro ?? {
                                introEnabled: false,
                                introDurationSec: 2.5,
                                introTitle: p.headline.badgeLabel || 'BREAKING NEWS',
                                introSubtitle: 'LIVE EXCLUSIVE REPORT',
                                introMediaUrl: null,
                                introMediaType: 'card',
                                outroEnabled: false,
                                outroDurationSec: 3,
                                outroTitle: 'THANKS FOR WATCHING',
                                outroSubtitle: 'LIKE • SHARE • SUBSCRIBE',
                                outroMediaUrl: null,
                                outroMediaType: 'card',
                              }),
                              outroEnabled: checked,
                            },
                          }));
                        }}
                      />
                    </div>
                  </div>
                  {project.introOutro?.outroEnabled && (
                    <>
                      <div className="ui-grid-2">
                        <div className="ui-field">
                          <label>Outro Headline</label>
                          <input
                            type="text"
                            value={project.introOutro.outroTitle}
                            onChange={(e) =>
                              onChange((p) => ({
                                ...p,
                                introOutro: { ...p.introOutro!, outroTitle: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="ui-field">
                          <label>Outro Duration</label>
                          <select
                            value={project.introOutro.outroDurationSec}
                            onChange={(e) =>
                              onChange((p) => ({
                                ...p,
                                introOutro: {
                                  ...p.introOutro!,
                                  outroDurationSec: parseFloat(e.target.value) || 3,
                                },
                              }))
                            }
                          >
                            <option value={2}>2s</option>
                            <option value={3}>3s</option>
                            <option value={4}>4s</option>
                            <option value={5}>5s</option>
                          </select>
                        </div>
                      </div>
                      <div className="ui-field">
                        <label>Outro Subtitle / CTA</label>
                        <input
                          type="text"
                          value={project.introOutro.outroSubtitle}
                          onChange={(e) =>
                            onChange((p) => ({
                              ...p,
                              introOutro: { ...p.introOutro!, outroSubtitle: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <label className="ui-btn" style={{ cursor: 'pointer', minHeight: 32, padding: '5px 10px', fontSize: 12 }}>
                          <Upload size={13} /> Upload Outro Photo/Video
                          <input
                            type="file"
                            accept="video/*,image/*"
                            hidden
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const isVid = f.type.startsWith('video/');
                              onChange((p) => ({
                                ...p,
                                introOutro: {
                                  ...p.introOutro!,
                                  outroMediaUrl: URL.createObjectURL(f),
                                  outroMediaType: isVid ? 'video' : 'image',
                                },
                              }));
                            }}
                          />
                        </label>
                        {project.introOutro.outroMediaUrl && (
                          <button
                            type="button"
                            className="ui-pill"
                            onClick={() =>
                              onChange((p) => ({
                                ...p,
                                introOutro: {
                                  ...p.introOutro!,
                                  outroMediaUrl: null,
                                  outroMediaType: 'card',
                                },
                              }))
                            }
                          >
                            Use Card
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Multiple Templates in One Video Sequencer */}
              <div className="ui-card">
                <div className="ui-card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Layers size={15} color="#881d38" /> Multiple Templates in One Video
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(project.sequenceEnabled)}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, sequenceEnabled: e.target.checked }))
                    }
                  />
                </div>
                <p style={{ fontSize: 11.5, color: '#6e6367', margin: '0 0 8px' }}>
                  Combine multiple layouts & headlines in one continuous bulletin video (Total: {getSequenceTotalSeconds(project)}s).
                </p>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                  <button
                    type="button"
                    className="ui-btn primary"
                    style={{ minHeight: 34, padding: '6px 10px', fontSize: 12 }}
                    onClick={() => {
                      const item: TemplateSequenceItem = {
                        id: `seq-${Date.now()}`,
                        title: `Scene ${(project.templateSequence?.length ?? 0) + 1}`,
                        durationSec: 5,
                        layoutVariant: project.layoutVariant,
                        frameStyle: project.frameStyle,
                        topText: project.topBar.text,
                        headlineBadge: project.headline.badgeLabel,
                        headlineTitle: project.headline.title,
                        storyBody: project.headline.storyBody,
                        accentColor: project.headline.badgeBg,
                        bannerBg: project.headline.bannerBg,
                        bannerTextColor: project.headline.textColor,
                        sceneMediaUrl: project.mainMedia.type === 'image' ? project.mainMedia.url : null,
                      };
                      onChange((p) => ({
                        ...p,
                        sequenceEnabled: true,
                        templateSequence: [...(p.templateSequence ?? []), item],
                      }));
                    }}
                  >
                    <Plus size={13} /> Add Current Look
                  </button>

                  <select
                    value={selectedPresetToAppend}
                    onChange={(e) => setSelectedPresetToAppend(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 130,
                      border: '1px solid #dcd0d4',
                      borderRadius: 8,
                      padding: '6px 8px',
                      fontSize: 12,
                      background: '#fff',
                    }}
                  >
                    {variants.length === 0 ? (
                      <option value="">Current Bulletin Style (Blank Slide)</option>
                    ) : (
                      variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title} ({v.aspectRatio})
                        </option>
                      ))
                    )}
                  </select>

                  <button
                    type="button"
                    className="ui-btn"
                    style={{ minHeight: 34, padding: '6px 10px', fontSize: 12 }}
                    onClick={() => {
                      const v = variants.find((x) => x.id === selectedPresetToAppend) ?? variants[0];
                      const item: TemplateSequenceItem = v
                        ? {
                            id: `seq-${Date.now()}`,
                            title: v.title,
                            durationSec: 5,
                            layoutVariant: v.layoutVariant,
                            frameStyle: v.frameStyle ?? 'none',
                            topText: v.topHeadline,
                            headlineBadge: v.badgeLabel ?? 'BREAKING NEWS',
                            headlineTitle: v.bottomHeadline,
                            storyBody: v.storyBody ?? project.headline.storyBody,
                            accentColor: v.accentColor,
                            bannerBg: v.bannerBg,
                            bannerTextColor: v.bannerTextColor ?? '#ffffff',
                            sceneMediaUrl: null,
                          }
                        : {
                            id: `seq-${Date.now()}`,
                            title: `Slide ${(project.templateSequence?.length ?? 0) + 1}`,
                            durationSec: 5,
                            layoutVariant: project.layoutVariant,
                            frameStyle: project.frameStyle,
                            topText: project.topBar.text,
                            headlineBadge: project.headline.badgeLabel,
                            headlineTitle: project.headline.title,
                            storyBody: project.headline.storyBody,
                            accentColor: project.topBar.bgColor,
                            bannerBg: project.headline.bannerBg,
                            bannerTextColor: project.headline.textColor,
                            sceneMediaUrl: null,
                          };
                      onChange((p) => ({
                        ...p,
                        sequenceEnabled: true,
                        templateSequence: [...(p.templateSequence ?? []), item],
                      }));
                    }}
                  >
                    <Plus size={13} /> Append Template
                  </button>
                </div>

                {(project.templateSequence ?? []).map((sc, idx, arr) => (
                  <div
                    key={sc.id}
                    style={{
                      background: '#faf5f7',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 9,
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        #{idx + 1} • {sc.title} ({sc.layoutVariant})
                      </span>
                      <div style={{ display: 'flex', gap: 3, alignItems: 'center', flexShrink: 0 }}>
                        {idx > 0 && (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Move Up"
                            style={{ width: 24, height: 24 }}
                            onClick={() => {
                              const next = [...arr];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              onChange((p) => ({ ...p, templateSequence: next }));
                            }}
                          >
                            <ChevronUp size={13} />
                          </button>
                        )}
                        {idx < arr.length - 1 && (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Move Down"
                            style={{ width: 24, height: 24 }}
                            onClick={() => {
                              const next = [...arr];
                              [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                              onChange((p) => ({ ...p, templateSequence: next }));
                            }}
                          >
                            <ChevronDown size={13} />
                          </button>
                        )}
                        <select
                          value={sc.durationSec}
                          onChange={(e) => {
                            const dur = parseInt(e.target.value, 10) || 5;
                            onChange((p) => ({
                              ...p,
                              templateSequence: (p.templateSequence ?? []).map((it) =>
                                it.id === sc.id ? { ...it, durationSec: dur } : it
                              ),
                            }));
                          }}
                          style={{
                            border: '1px solid #d9ced2',
                            borderRadius: 6,
                            padding: '2px 6px',
                            fontSize: 11,
                            background: '#fff',
                          }}
                        >
                          {[3, 5, 8, 10, 15, 20].map((d) => (
                            <option key={d} value={d}>
                              {d}s
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 24, height: 24 }}
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              templateSequence: (p.templateSequence ?? []).filter((it) => it.id !== sc.id),
                            }))
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={sc.headlineTitle}
                      placeholder="Scene breaking headline..."
                      onChange={(e) => {
                        const val = e.target.value;
                        onChange((p) => ({
                          ...p,
                          templateSequence: (p.templateSequence ?? []).map((it) =>
                            it.id === sc.id ? { ...it, headlineTitle: val } : it
                          ),
                        }));
                      }}
                      style={{
                        width: '100%',
                        border: '1px solid #dcd0d4',
                        borderRadius: 7,
                        padding: '6px 8px',
                        fontSize: 12.5,
                        background: '#fff',
                        marginBottom: 6,
                      }}
                    />
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      <label className="ui-pill" style={{ cursor: 'pointer', fontSize: 11, padding: '3px 9px', minHeight: 0 }}>
                        <ImageIcon size={11} /> {sc.sceneMediaUrl ? 'Change Photo' : 'Add Scene Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = URL.createObjectURL(f);
                            onChange((p) => ({
                              ...p,
                              templateSequence: (p.templateSequence ?? []).map((it) =>
                                it.id === sc.id ? { ...it, sceneMediaUrl: url } : it
                              ),
                            }));
                          }}
                        />
                      </label>
                      {sc.sceneMediaUrl && (
                        <button
                          type="button"
                          className="ui-pill"
                          style={{ fontSize: 11, padding: '3px 9px', minHeight: 0 }}
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              templateSequence: (p.templateSequence ?? []).map((it) =>
                                it.id === sc.id ? { ...it, sceneMediaUrl: null } : it
                              ),
                            }))
                          }
                        >
                          Use Main Media
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="ui-card">
                <div className="ui-card-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={15} color="#7e2d40" /> Broadcast Animations & Alerts
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>Breaking Shimmer Sweep</span>
                  <input
                    type="checkbox"
                    checked={project.effects.breakingSweep}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        effects: { ...p.effects, breakingSweep: e.target.checked },
                      }))
                    }
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>Urgent Red Pulse Edge</span>
                  <input
                    type="checkbox"
                    checked={project.effects.urgentGlow}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        effects: { ...p.effects, urgentGlow: e.target.checked },
                      }))
                    }
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>Breaking Badge Pulse</span>
                  <input
                    type="checkbox"
                    checked={project.effects.pulseBadge}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        effects: { ...p.effects, pulseBadge: e.target.checked },
                      }))
                    }
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>2s Breaking Flash Intro</span>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {project.effects.breakingIntro && (
                      <button type="button" className="ui-pill active" onClick={onSyncStart}>
                        Replay Intro
                      </button>
                    )}
                    <input
                      type="checkbox"
                      checked={project.effects.breakingIntro}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChange((p) => ({
                          ...p,
                          effects: { ...p.effects, breakingIntro: checked },
                        }));
                        if (checked) onSyncStart();
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="ui-card">
                <div className="ui-card-title">
                  <span>Layout Variant, Fit & Frame Border</span>
                </div>
              <div className="ui-field">
                <label>Theme Layout Mode</label>
                <select
                  value={project.layoutVariant}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      layoutVariant: e.target.value as LayoutVariant,
                    }))
                  }
                >
                  {[
                    { value: 'standard', label: 'Standard Breaking Desk' },
                    { value: 'pip-chroma', label: 'Anchor PiP Cutout' },
                    { value: 'story-full', label: 'Full Story Card' },
                    { value: 'split-50', label: '50/50 Dual Split' },
                    { value: 'dual-box', label: 'Dual Captions Box' },
                    { value: 'reporter-split', label: 'Reporter + Footage Split' },
                    { value: 'right-story', label: 'Video + Right Story Panel' },
                    { value: 'right-story-pip', label: 'Video + Story + Anchor PiP' },
                  ].map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ui-field">
                <label>Main Video Framing</label>
                <div className="ui-pill-row">
                  {(['cover', 'blur-bg', 'contain'] as MediaFitMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`ui-pill ${project.mainMedia.fitMode === m ? 'active' : ''}`}
                      onClick={() =>
                        onChange((p) => ({ ...p, mainMedia: { ...p.mainMedia, fitMode: m } }))
                      }
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ui-field">
                <label>Border Style</label>
                <div className="ui-pill-row">
                  {(
                    [
                      'none',
                      'news-red',
                      'prime-gold',
                      'express-yellow',
                      'gold-festive',
                      'tricolor-republic',
                      'studio-border',
                    ] as const
                  ).map((fs) => (
                    <button
                      key={fs}
                      type="button"
                      className={`ui-pill ${project.frameStyle === fs ? 'active' : ''}`}
                      onClick={() => onChange((p) => ({ ...p, frameStyle: fs }))}
                    >
                      {fs}
                    </button>
                  ))}
                </div>
              </div>

              {isAdmin ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <label className="ui-btn" style={{ cursor: 'pointer' }}>
                    <ImageIcon size={14} /> Upload Custom Frame (Auto-Detect)
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        void detectTemplateZonesFromImage(f).then(({ zones, dataUrl }) => {
                          onChange((p) => ({
                            ...p,
                            frameOverlayUrl: dataUrl,
                            customZones: zones,
                          }));
                          setZoneVerifyState({ frameUrl: dataUrl, initialZones: zones });
                        });
                      }}
                    />
                  </label>
                  {project.frameOverlayUrl && (
                    <>
                      <button
                        type="button"
                        className="ui-btn primary"
                        style={{ background: '#6d28d9' }}
                        onClick={() => {
                          if (project.customZones) {
                            setZoneVerifyState({
                              frameUrl: project.frameOverlayUrl!,
                              initialZones: project.customZones,
                            });
                          } else {
                            void detectTemplateZonesFromImage(project.frameOverlayUrl!).then(({ zones }) => {
                              setZoneVerifyState({
                                frameUrl: project.frameOverlayUrl!,
                                initialZones: zones,
                              });
                            });
                          }
                        }}
                      >
                        <Sparkles size={14} /> Check / Adjust Zones
                      </button>
                      <button
                        type="button"
                        className="ui-btn"
                        onClick={() =>
                          onChange((p) => ({ ...p, frameOverlayUrl: null, customZones: null }))
                        }
                      >
                        Clear Frame
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div
                  style={{
                    fontSize: 12,
                    color: '#5b21b6',
                    background: '#f5f3ff',
                    border: '1px solid #ddd6fe',
                    borderRadius: 8,
                    padding: '8px 10px',
                    fontWeight: 600,
                  }}
                >
                  Custom templates & frames can only be added by Admin.
                </div>
              )}
            </div>
            </>
          )}
            </>
          )}
        </section>
        </div>

        {/* Bottom 7-Icon Dock on Mobile / Left Vertical Tool Rail on Desktop */}
        {!keyboardOpen && (
          <nav className="editor-dock">
            {dockTools.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`dock-btn ${activePanel === t.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTool(t.id);
                  setActivePanel(t.id);
                }}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
      )}

      {/* Quick Pick Scene & Stock Clip Modal */}
      {showQuickPickModal && (
        <div className="modal-backdrop" onClick={() => setShowQuickPickModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ui-card-title">
              <span>Quick Pick File / Studio Scene</span>
              <button type="button" className="icon-btn" onClick={() => setShowQuickPickModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="studio-action-purple"
                onClick={() => {
                  setShowQuickPickModal(false);
                  mainFileInputRef.current?.click();
                }}
              >
                <Upload size={14} /> Upload Video / Photo
              </button>
              <label className="studio-action-purple" style={{ cursor: 'pointer', background: '#4c1d95' }}>
                <ImageIcon size={14} /> + Photo Slideshow
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    handleSlideshowUpload(e);
                    setShowQuickPickModal(false);
                    setActivePanel('clips');
                  }}
                />
              </label>
            </div>
            <div className="step2-section-label" style={{ fontSize: 13 }}>
              Built-in Broadcast Scenes
            </div>
            <div className="step2-grid">
              {(Object.entries(STOCK_SCENES) as [string, string][]).map(([key, url]) => (
                <button
                  key={key}
                  type="button"
                  className="step2-tpl-card"
                  style={{ padding: 5, cursor: 'pointer', textAlign: 'left' }}
                  onClick={() => {
                    onChange((p) => ({
                      ...p,
                      mainMedia: {
                        ...p.mainMedia,
                        type: 'image',
                        url,
                        slideshowUrls: [],
                        name: key.replace('-', ' ').toUpperCase(),
                      },
                    }));
                    setShowQuickPickModal(false);
                    setActivePanel('clips');
                  }}
                >
                  <img
                    src={url}
                    alt={key}
                    style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 6 }}
                  />
                  <div style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 3px 1px', textTransform: 'capitalize' }}>
                    {key.replace('-', ' ')}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Timeline Sheet Modal */}
      {showTimelineModal && (
        <div className="modal-backdrop" onClick={() => setShowTimelineModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ui-card-title">
              <span>Broadcast Tracks & Project Info</span>
              <button type="button" className="icon-btn" onClick={() => setShowTimelineModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="ui-card">
              <div className="ui-field" style={{ marginBottom: 0 }}>
                <label>Project / Bulletin Name</label>
                <input
                  type="text"
                  value={project.name}
                  onChange={(e) => onChange((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
            </div>
            <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>Track 1 — Main Video / Photo</div>
                  <div style={{ fontSize: 11.5, color: '#6e6367' }}>{project.mainMedia.name}</div>
                </div>
                {project.mainMedia.type === 'video' && (
                  <button
                    type="button"
                    className={`ui-pill ${!project.mainMedia.muted ? 'active' : ''}`}
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        mainMedia: { ...p.mainMedia, muted: !p.mainMedia.muted },
                      }))
                    }
                  >
                    {project.mainMedia.muted ? 'Muted' : 'Audio ON'}
                  </button>
                )}
              </div>
              {(project.mainMedia.type === 'image' || project.mainMedia.type === 'slideshow') && (
                <div className="ui-field" style={{ marginBottom: 0 }}>
                  <label>Photo Motion (Ken Burns)</label>
                  <div className="ui-pill-row">
                    {(
                      [
                        { id: 'none', label: 'Static' },
                        { id: 'zoom-in', label: 'Zoom In' },
                        { id: 'zoom-out', label: 'Zoom Out' },
                        { id: 'pan', label: 'Slow Pan' },
                      ] as const
                    ).map((kb) => (
                      <button
                        key={kb.id}
                        type="button"
                        className={`ui-pill ${project.mainMedia.kenBurns === kb.id ? 'active' : ''}`}
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            mainMedia: { ...p.mainMedia, kenBurns: kb.id },
                          }))
                        }
                      >
                        {kb.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="ui-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Track 2 — Anchor PiP</div>
                <div style={{ fontSize: 11.5, color: '#6e6367' }}>
                  {project.pipMedia.enabled ? project.pipMedia.name : 'Disabled'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={project.pipMedia.enabled}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    pipMedia: { ...p.pipMedia, enabled: e.target.checked },
                  }))
                }
              />
            </div>
            <div className="ui-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Track 3 — BGM & Voice-Over</div>
                <div style={{ fontSize: 11.5, color: '#6e6367' }}>
                  BGM: {project.audio.bgmName} • VO: {project.audio.voiceOverUrl ? 'Recorded' : 'None'}
                </div>
              </div>
              <button
                type="button"
                className={`ui-pill ${project.audio.bgmType !== 'none' ? 'active' : ''}`}
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    audio: {
                      ...p.audio,
                      bgmType: p.audio.bgmType === 'none' ? 'builtin-breaking' : 'none',
                    },
                  }))
                }
              >
                {project.audio.bgmType === 'none' ? 'BGM Off' : 'BGM On'}
              </button>
            </div>
            <button type="button" className="ui-btn primary" style={{ width: '100%' }} onClick={onSyncStart}>
              Sync & Restart All Tracks from 00:00
            </button>
          </div>
        </div>
      )}

      {/* Export Sheet Modal */}
      {showExportModal && (
        <div className="modal-backdrop" onClick={() => setShowExportModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ui-card-title">
              <span>Export Video ({RESOLUTION_MAP[project.resolution].label})</span>
              <button type="button" className="icon-btn" onClick={() => setShowExportModal(false)}>
                <X size={18} />
              </button>
            </div>

            {!isExporting && !isFinalizingExport ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="ui-card" style={{ marginBottom: 0 }}>
                  <div className="ui-field">
                    <label>Export Resolution Speed</label>
                    <div className="ui-pill-row">
                      {(
                        [
                          { id: 'turbo-540p', label: 'Turbo 540p (4× Fast)' },
                          { id: 'fast-720p', label: 'Fast HD 720p' },
                          { id: 'native', label: 'Original Size' },
                        ] as const
                      ).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          className={`ui-pill ${exportScale === sc.id ? 'active' : ''}`}
                          onClick={() => setExportScale(sc.id)}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="ui-field">
                    <label>Bitrate Quality</label>
                    <div className="ui-pill-row">
                      {(
                        [
                          { id: 'compact', label: 'Fast (2.5M)' },
                          { id: 'standard', label: 'HD (4.5M)' },
                          { id: 'high', label: 'High (7.5M)' },
                        ] as const
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          className={`ui-pill ${exportQuality === q.id ? 'active' : ''}`}
                          onClick={() => setExportQuality(q.id)}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="ui-field" style={{ marginBottom: 0 }}>
                    <label>Frame Rate</label>
                    <div className="ui-pill-row">
                      {([24, 30, 60] as const).map((fpsVal) => (
                        <button
                          key={fpsVal}
                          type="button"
                          className={`ui-pill ${exportFps === fpsVal ? 'active' : ''}`}
                          onClick={() => setExportFps(fpsVal)}
                        >
                          {fpsVal} FPS{fpsVal === 24 ? ' (Fast)' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                  {(project.sequenceEnabled || project.introOutro?.outroEnabled) && (
                    <button
                      type="button"
                      className="ui-btn primary"
                      onClick={() =>
                        onStartExport({
                          durationSec: Math.ceil(getSequenceTotalSeconds(project)),
                          fps: exportFps,
                          quality: exportQuality,
                          scale: exportScale,
                        })
                      }
                    >
                      <Video size={14} /> Export Full Story ({getSequenceTotalSeconds(project)}s)
                    </button>
                  )}
                  <button
                    type="button"
                    className={`ui-btn ${project.sequenceEnabled || project.introOutro?.outroEnabled ? '' : 'primary'}`}
                    onClick={() =>
                      onStartExport({ fps: exportFps, quality: exportQuality, scale: exportScale })
                    }
                  >
                    <Video size={14} /> Start Live Export
                  </button>
                  {project.mainMedia.type === 'video' && videoDuration > 1 && (
                    <button
                      type="button"
                      className="ui-btn"
                      onClick={() =>
                        onStartExport({
                          durationSec: Math.ceil(videoDuration),
                          fps: exportFps,
                          quality: exportQuality,
                          scale: exportScale,
                        })
                      }
                    >
                      Match Clip ({Math.ceil(videoDuration)}s)
                    </button>
                  )}
                  {[5, 10, 15, 30, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className="ui-btn"
                      onClick={() =>
                        onStartExport({
                          durationSec: sec,
                          fps: exportFps,
                          quality: exportQuality,
                          scale: exportScale,
                        })
                      }
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
                <button type="button" className="ui-btn" onClick={onTakeSnapshot}>
                  <Camera size={14} /> Save Thumbnail PNG
                </button>
              </div>
            ) : isFinalizingExport ? (
              <div className="ui-card" style={{ borderColor: '#881d38', textAlign: 'center', padding: 16 }}>
                <div style={{ fontWeight: 800, color: '#881d38', marginBottom: 4 }}>
                  Finalizing & Saving Video File...
                </div>
                <div style={{ fontSize: 12, color: '#6e6367' }}>
                  Flushing last encoded frames & audio track
                </div>
              </div>
            ) : (
              <div className="ui-card" style={{ borderColor: '#dc2626' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#dc2626' }}>
                      Rendering Bulletin... {exportSeconds}s
                      {exportTargetSeconds ? ` / ${exportTargetSeconds}s` : ''}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#6e6367' }}>
                      {exportScale} • {exportFps} FPS (Live {renderFps || exportFps} FPS) • {exportQuality.toUpperCase()}
                    </div>
                  </div>
                  <button type="button" className="ui-btn primary" onClick={onStopExport}>
                    <Square size={14} /> Stop
                  </button>
                </div>
                {exportTargetSeconds && (
                  <div
                    style={{
                      marginTop: 8,
                      height: 6,
                      borderRadius: 999,
                      background: '#f3e8ec',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, (exportSeconds / exportTargetSeconds) * 100)}%`,
                        background: '#7e2d40',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {exportedUrl && (
              <div style={{ marginTop: 12 }}>
                <video
                  controls
                  src={exportedUrl}
                  style={{ width: '100%', maxHeight: 210, borderRadius: 10, background: '#000' }}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginTop: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a
                      href={exportedUrl}
                      download={`news-banao-${Date.now()}.${exportedExt}`}
                      className="ui-btn primary"
                      style={{ textDecoration: 'none' }}
                    >
                      <Download size={14} /> Download (.{exportedExt})
                    </a>
                    <button type="button" className="ui-btn" onClick={onShareExport}>
                      <Share2 size={14} /> Share
                    </button>
                  </div>
                  {exportedSizeBytes > 0 && (
                    <span className="ui-pill" style={{ fontSize: 11 }}>
                      {exportedExt.toUpperCase()} • {(exportedSizeBytes / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {zoneVerifyState && (
        <ZoneCheckModal
          title="Auto-Detected Template Zones — Please Check"
          frameUrl={zoneVerifyState.frameUrl}
          initialZones={zoneVerifyState.initialZones}
          onConfirm={(verifiedZones) => {
            onChange((p) => ({
              ...p,
              frameOverlayUrl: zoneVerifyState.frameUrl,
              customZones: verifiedZones,
            }));
            setZoneVerifyState(null);
          }}
          onCancel={() => setZoneVerifyState(null)}
        />
      )}
    </>
  );
};
