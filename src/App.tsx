import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Folder, Heart, Home, Image as ImageIcon, LayoutGrid, Plus, Settings, Sparkles, Trash2, X } from 'lucide-react';
import { EditorScreen } from './components/EditorScreen';
import { HomeScreen } from './components/HomeScreen';
import { FavouritesScreen, MyFramesScreen, ProjectsScreen } from './components/LibraryScreens';
import { LoginScreen } from './components/LoginScreen';
import { RenderScreen } from './components/RenderScreen';
import { ThemeDetailScreen } from './components/ThemeDetailScreen';
import { ZoneCheckModal } from './components/ZoneCheckModal';
import {
  ALL_LANGUAGE_CODES,
  AppLanguageCode,
  getSavedAppLanguage,
  LANGUAGE_PACKS,
  setSavedAppLanguage,
} from './i18n/languages';
import {
  AppUser,
  fetchBootstrap,
  fetchCurrentSession,
  getApiBaseUrl,
  getAuthToken,
  getCachedAppConfig,
  getCachedAuthUser,
  RemoteAppConfig,
  reportUserActivity,
  setAuthToken,
  setCachedAppConfig,
  setCachedAuthUser,
} from './engine/apiClient';
import { BroadcastAudioMixer } from './engine/audioMixer';
import { RenderMediaSources, renderNewsFrame } from './engine/canvasRenderer';
import {
  buildChromaCutoutFrameCanvas,
  detectTemplateZonesFromImage,
} from './engine/zoneDetector';
import {
  applyAppUpdate,
  checkForAppUpdate,
  getLocalBuildId,
  loadCachedRemoteFeed,
  mergeWithBundledTemplates,
  ONE_HOUR_MS,
  RemoteTemplatesFeed,
  syncRemoteTemplates,
} from './engine/liveSync';
import {
  CATEGORY_SAMPLE_HEADLINES,
  createProjectFromVariant,
  RESOLUTION_MAP,
} from './templates/presets';
import {
  AppScreen,
  CustomFrameItem,
  CustomZoneLayout,
  EditableTarget,
  NewsProjectState,
  ThemeVariantItem,
} from './types';

export interface RenderHistoryItem {
  id: string;
  url: string;
  ext: string;
  sizeBytes: number;
  tookSec: number;
  resolution: string;
  createdAt: number;
}

const PROJECTS_KEY = 'news-banno-projects-v2';
const FAVS_KEY = 'news-banno-favs-v2';
const BRAND_DEFAULTS_KEY = 'news-banno-brand-v1';
const AUTO_OTA_KEY = 'news-banno-auto-ota-v1';

async function imageSourceToDataUrl(src: string | File, maxSize = 240): Promise<string | null> {
  if (typeof src === 'string' && src.startsWith('data:image/')) return src;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let objectUrl: string | null = null;
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 128) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 128) * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        const data = c.toDataURL('image/png');
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        resolve(data);
      } catch {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    if (typeof src === 'string') {
      img.src = src;
    } else {
      objectUrl = URL.createObjectURL(src);
      img.src = objectUrl;
    }
  });
}

function loadSavedBrandDefaults(): Partial<NewsProjectState['channel']> {
  try {
    const raw = localStorage.getItem(BRAND_DEFAULTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<NewsProjectState['channel']>;
  } catch {
    return {};
  }
}

export default function App() {
  const [authToken, setAuthTokenState] = useState<string | null>(() => getAuthToken());
  const [authUser, setAuthUser] = useState<AppUser | null>(() =>
    getAuthToken() ? getCachedAuthUser() : null
  );
  const [remoteConfig, setRemoteConfig] = useState<RemoteAppConfig | null>(() =>
    getCachedAppConfig()
  );
  const [authChecking, setAuthChecking] = useState<boolean>(() =>
    Boolean(getAuthToken() && !getCachedAuthUser())
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [appLang, setAppLang] = useState<AppLanguageCode>(() => getSavedAppLanguage());
  const langPack = LANGUAGE_PACKS[appLang];

  const handleChangeAppLang = useCallback((nextLang: AppLanguageCode) => {
    setAppLang(nextLang);
    setSavedAppLanguage(nextLang);
  }, []);

  const [screen, setScreen] = useState<AppScreen>('home');
  const [themeView, setThemeView] = useState<{ id: string; title: string }>({
    id: 'theme-41',
    title: 'Theme-41',
  });

  const [docState, setDocState] = useState<{
    project: NewsProjectState;
    past: NewsProjectState[];
    future: NewsProjectState[];
  }>(() => ({
    project: createProjectFromVariant(),
    past: [],
    future: [],
  }));
  const project = docState.project;
  const historyPast = docState.past;
  const historyFuture = docState.future;
  const [savedProjects, setSavedProjects] = useState<NewsProjectState[]>(() => {
    try {
      const raw = localStorage.getItem(PROJECTS_KEY);
      return raw ? (JSON.parse(raw) as NewsProjectState[]) : [];
    } catch {
      return [];
    }
  });
  const [favourites, setFavourites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [customFrames, setCustomFrames] = useState<CustomFrameItem[]>([]);
  const [remoteFeed, setRemoteFeed] = useState<RemoteTemplatesFeed | null>(() =>
    loadCachedRemoteFeed()
  );
  const [isSyncingTemplates, setIsSyncingTemplates] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [remoteLiveUrl, setRemoteLiveUrl] = useState<string | undefined>(undefined);
  const [remoteBuildId, setRemoteBuildId] = useState<string | undefined>(undefined);
  const [autoOtaEnabled, setAutoOtaEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTO_OTA_KEY) !== 'false';
    } catch {
      return true;
    }
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [selectedTarget, setSelectedTarget] = useState<EditableTarget | null>(null);
  const [showSafeGuides, setShowSafeGuides] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [showBrandModal, setShowBrandModal] = useState(false);
  const [brandDraft, setBrandDraft] = useState<NewsProjectState['channel']>(() => ({
    ...createProjectFromVariant().channel,
    ...loadSavedBrandDefaults(),
  }));
  const [applyBrandToCurrent, setApplyBrandToCurrent] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [isFinalizingExport, setIsFinalizingExport] = useState(false);
  const [exportSeconds, setExportSeconds] = useState(0);
  const [exportTargetSeconds, setExportTargetSeconds] = useState<number | null>(null);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedBlob, setExportedBlob] = useState<Blob | null>(null);
  const [exportedExt, setExportedExt] = useState('webm');
  const [exportedSizeBytes, setExportedSizeBytes] = useState(0);
  const [renderFps, setRenderFps] = useState(0);
  const [avgFrameMs, setAvgFrameMs] = useState(0);
  const [lastRenderTookSec, setLastRenderTookSec] = useState<number | null>(null);
  const [renderHistory, setRenderHistory] = useState<RenderHistoryItem[]>([]);
  const [pendingZoneCheck, setPendingZoneCheck] = useState<{
    title: string;
    frameUrl: string;
    initialZones: CustomZoneLayout;
    onApply: (zones: CustomZoneLayout) => void;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportOverrideDimsRef = useRef<{ width: number; height: number } | null>(null);
  const renderStartedAtRef = useRef<number>(0);
  const exportTargetFpsRef = useRef<number>(30);
  const nextExportFrameAtRef = useRef<number>(0);
  const exportVideoTrackRef = useRef<(MediaStreamTrack & { requestFrame?: () => void }) | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const mainVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const outroVideoRef = useRef<HTMLVideoElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const voAudioRef = useRef<HTMLAudioElement | null>(null);

  const mainImageRef = useRef<HTMLImageElement | null>(null);
  const slideshowImagesRef = useRef<HTMLImageElement[]>([]);
  const pipImageRef = useRef<HTMLImageElement | null>(null);
  const logoImageRef = useRef<HTMLImageElement | null>(null);
  const frameImageRef = useRef<HTMLImageElement | HTMLCanvasElement | null>(null);
  const stickerImageRef = useRef<HTMLImageElement | null>(null);
  const introImageRef = useRef<HTMLImageElement | null>(null);
  const outroImageRef = useRef<HTMLImageElement | null>(null);
  const sequenceImagesRef = useRef<Record<string, HTMLImageElement>>({});
  const templateStickerImagesRef = useRef<Record<string, HTMLImageElement>>({});
  const previewPhaseRef = useRef<'intro' | 'outro' | null>(null);
  const previewPhaseTimerRef = useRef<number | null>(null);
  const exportTargetSecRef = useRef<number | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const playheadMsRef = useRef<number>(0);
  const lastFrameAtRef = useRef<number>(performance.now());
  const exportedUrlRef = useRef<string | null>(null);
  const isPopNavRef = useRef<boolean>(false);
  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;
  const renderLoopStateRef = useRef({
    project,
    authPlan: authUser?.plan,
    remoteConfig,
    isPlaying,
    isExporting,
    selectedTarget,
    showSafeGuides,
  });
  renderLoopStateRef.current = {
    project,
    authPlan: authUser?.plan,
    remoteConfig,
    isPlaying,
    isExporting,
    selectedTarget,
    showSafeGuides,
  };

  const mixerRef = useRef<BroadcastAudioMixer | null>(null);
  const exporterRef = useRef<MediaRecorder | null>(null);
  const exportChunksRef = useRef<Blob[]>([]);
  const exportTimerRef = useRef<number | null>(null);
  const autoStopTimerRef = useRef<number | null>(null);
  const exportPumpTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  }, []);

  const { categories, collections, variants } = mergeWithBundledTemplates(remoteFeed);

  const runTemplateSync = useCallback(
    async (force = false) => {
      setIsSyncingTemplates(true);
      try {
        const res = await syncRemoteTemplates(force);
        if (res.feed) setRemoteFeed(res.feed);
        if (force) {
          showToast(res.updated ? 'Templates refreshed!' : 'Templates already up to date');
        }
      } finally {
        setIsSyncingTemplates(false);
      }
    },
    [showToast]
  );

  const runAppUpdateCheck = useCallback(
    async (manual = false) => {
      const { hasUpdate, remote } = await checkForAppUpdate(manual);
      if (hasUpdate && remote) {
        setUpdateAvailable(true);
        setRemoteLiveUrl(remote.liveUrl);
        setRemoteBuildId(remote.buildId);
        const isPackagedApk =
          window.location.port !== '5173' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        // Never force-reload live web pages on boot (breaks max-age=600 reload loops);
        // only auto-transition an outdated packaged localhost APK once per buildId.
        if (manual || (isPackagedApk && autoOtaEnabled)) {
          showToast('Updating studio to latest version...');
          window.setTimeout(() => {
            void applyAppUpdate(remote.liveUrl, remote.buildId);
          }, 600);
        }
      } else if (manual) {
        showToast('App is up to date');
      }
    },
    [autoOtaEnabled, showToast]
  );

  // Sync templates, check OTA app update, and verify user session with Admin server
  useEffect(() => {
    void runTemplateSync(false);
    void runAppUpdateCheck(false);

    const verifyAuth = async () => {
      if (!authToken) {
        const boot = await fetchBootstrap();
        if (boot?.appConfig) {
          setRemoteConfig(boot.appConfig);
          setCachedAppConfig(boot.appConfig);
        }
        setAuthChecking(false);
        return;
      }
      try {
        const sess = await fetchCurrentSession(authToken);
        setAuthUser(sess.user);
        setCachedAuthUser(sess.user);
        setRemoteConfig(sess.appConfig);
        setCachedAppConfig(sess.appConfig);
        setAuthNotice(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Session expired';
        if (/blocked|pending|expired|not found|required/i.test(msg)) {
          setAuthToken(null);
          setAuthTokenState(null);
          setAuthUser(null);
          setAuthNotice(msg);
        }
      } finally {
        setAuthChecking(false);
      }
    };

    void verifyAuth();

    const hourlyTimer = window.setInterval(() => {
      void runTemplateSync(false);
      void runAppUpdateCheck(false);
    }, ONE_HOUR_MS);

    const sessionTimer = window.setInterval(() => {
      void verifyAuth();
    }, 5 * 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runTemplateSync(false);
        void verifyAuth();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(hourlyTimer);
      clearInterval(sessionTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [authToken, runTemplateSync, runAppUpdateCheck]);

  const applyBrandDefaults = useCallback((base: NewsProjectState): NewsProjectState => {
    const saved = loadSavedBrandDefaults();
    if (!Object.keys(saved).length) return base;
    return {
      ...base,
      channel: {
        ...base.channel,
        ...saved,
        logoUrl: saved.logoUrl ?? base.channel.logoUrl,
      },
    };
  }, []);

  const persistBrandChannel = useCallback(
    async (channelInput: NewsProjectState['channel'], updateActiveProject = false) => {
      try {
        let persistentLogo = channelInput.logoUrl;
        if (persistentLogo && !persistentLogo.startsWith('data:image/') && !persistentLogo.startsWith('./')) {
          persistentLogo = (await imageSourceToDataUrl(persistentLogo, 360)) ?? null;
        }
        const toSave: NewsProjectState['channel'] = {
          ...channelInput,
          logoUrl: persistentLogo,
        };
        localStorage.setItem(BRAND_DEFAULTS_KEY, JSON.stringify(toSave));
        setBrandDraft(toSave);
        if (updateActiveProject) {
          setDocState((s) => ({
            ...s,
            project: { ...s.project, channel: { ...s.project.channel, ...toSave } },
          }));
        }
        showToast('Default channel logo & name saved!');
      } catch {
        showToast('Could not save channel defaults');
      }
    },
    [showToast]
  );

  const handleSaveBrandDefaults = useCallback(() => {
    void persistBrandChannel(project.channel, false);
  }, [persistBrandChannel, project.channel]);

  const handleExportProjectsBackup = () => {
    const data = JSON.stringify({ projects: savedProjects, favourites }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `samachar-banao-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    showToast('Backup JSON downloaded');
  };

  const handleImportProjectsBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          projects?: NewsProjectState[];
          favourites?: string[];
        };
        if (Array.isArray(parsed.projects)) {
          setSavedProjects(parsed.projects);
          localStorage.setItem(PROJECTS_KEY, JSON.stringify(parsed.projects));
        }
        if (Array.isArray(parsed.favourites)) {
          setFavourites(parsed.favourites);
          localStorage.setItem(FAVS_KEY, JSON.stringify(parsed.favourites));
        }
        showToast('Backup restored!');
      } catch {
        showToast('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  const resetProjectDocument = useCallback((nextProject: NewsProjectState) => {
    setDocState({
      project: nextProject,
      past: [],
      future: [],
    });
  }, []);

  const updateProject = useCallback(
    (updater: (prev: NewsProjectState) => NewsProjectState) => {
      setDocState((s) => {
        const next = updater(s.project);
        if (next === s.project) return s;
        return {
          project: next,
          past: [...s.past.slice(-39), s.project],
          future: [],
        };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setDocState((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      return {
        project: previous,
        past: s.past.slice(0, -1),
        future: [s.project, ...s.future.slice(0, 39)],
      };
    });
    setSelectedTarget(null);
  }, []);

  const handleRedo = useCallback(() => {
    setDocState((s) => {
      if (s.future.length === 0) return s;
      const nextProj = s.future[0];
      return {
        project: nextProj,
        past: [...s.past.slice(-39), s.project],
        future: s.future.slice(1),
      };
    });
    setSelectedTarget(null);
  }, []);

  // Load image assets
  useEffect(() => {
    if (project.mainMedia.type === 'image' && project.mainMedia.url) {
      const img = new Image();
      img.src = project.mainMedia.url;
      img.onload = () => {
        mainImageRef.current = img;
      };
    } else {
      mainImageRef.current = null;
    }
  }, [project.mainMedia.type, project.mainMedia.url]);

  useEffect(() => {
    if (project.mainMedia.type === 'slideshow' && project.mainMedia.slideshowUrls?.length) {
      const loaded: HTMLImageElement[] = [];
      project.mainMedia.slideshowUrls.forEach((u, idx) => {
        const img = new Image();
        img.src = u;
        img.onload = () => {
          loaded[idx] = img;
          slideshowImagesRef.current = loaded.filter(Boolean);
        };
      });
    } else {
      slideshowImagesRef.current = [];
    }
  }, [project.mainMedia.type, project.mainMedia.slideshowUrls]);

  useEffect(() => {
    if (project.pipMedia.type === 'image' && project.pipMedia.url) {
      const img = new Image();
      img.src = project.pipMedia.url;
      img.onload = () => {
        pipImageRef.current = img;
      };
    } else {
      pipImageRef.current = null;
    }
  }, [project.pipMedia.type, project.pipMedia.url]);

  useEffect(() => {
    if (project.channel.logoUrl) {
      const img = new Image();
      img.src = project.channel.logoUrl;
      img.onload = () => {
        logoImageRef.current = img;
      };
    } else {
      logoImageRef.current = null;
    }
  }, [project.channel.logoUrl]);

  useEffect(() => {
    if (project.frameOverlayUrl) {
      const img = new Image();
      if (project.frameOverlayUrl.startsWith('http')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (project.customZones?.chromaGreenCutout) {
          frameImageRef.current = buildChromaCutoutFrameCanvas(img);
        } else {
          frameImageRef.current = img;
        }
      };
      img.src = project.frameOverlayUrl;
    } else {
      frameImageRef.current = null;
    }
  }, [project.frameOverlayUrl, project.customZones?.chromaGreenCutout]);

  useEffect(() => {
    if (project.watermark.imageUrl) {
      const img = new Image();
      img.src = project.watermark.imageUrl;
      img.onload = () => {
        stickerImageRef.current = img;
      };
    } else {
      stickerImageRef.current = null;
    }
  }, [project.watermark.imageUrl]);

  useEffect(() => {
    const io = project.introOutro;
    if (io?.introMediaType === 'image' && io.introMediaUrl) {
      const img = new Image();
      img.src = io.introMediaUrl;
      img.onload = () => {
        introImageRef.current = img;
      };
    } else {
      introImageRef.current = null;
    }
    if (io?.outroMediaType === 'image' && io.outroMediaUrl) {
      const img = new Image();
      img.src = io.outroMediaUrl;
      img.onload = () => {
        outroImageRef.current = img;
      };
    } else {
      outroImageRef.current = null;
    }
    return () => {
      // keep existing cache
    };
  }, [project.introOutro?.introMediaType, project.introOutro?.introMediaUrl, project.introOutro?.outroMediaType, project.introOutro?.outroMediaUrl]);

  useEffect(() => {
    const stickers = project.customZones?.customStickers ?? [];
    stickers.forEach((st) => {
      if (st.imageUrl && templateStickerImagesRef.current[st.id]?.src !== st.imageUrl) {
        const img = new Image();
        if (st.imageUrl.startsWith('http')) img.crossOrigin = 'anonymous';
        img.onload = () => {
          templateStickerImagesRef.current = {
            ...templateStickerImagesRef.current,
            [st.id]: img,
          };
        };
        img.src = st.imageUrl;
      }
    });
  }, [project.customZones?.customStickers]);

  useEffect(() => {
    const seq = project.templateSequence || [];
    seq.forEach((item) => {
      if (item.sceneMediaUrl && !sequenceImagesRef.current[item.id]?.src.includes(item.sceneMediaUrl)) {
        const img = new Image();
        img.src = item.sceneMediaUrl;
        img.onload = () => {
          sequenceImagesRef.current[item.id] = img;
        };
      }
    });
  }, [project.templateSequence]);

  // Sync main video playback rate & progress
  useEffect(() => {
    const v = mainVideoRef.current;
    if (!v) return;
    v.playbackRate = project.mainMedia.playbackRate ?? 1;
  }, [project.mainMedia.playbackRate, project.mainMedia.url]);

  useEffect(() => {
    const v = mainVideoRef.current;
    if (!v || project.mainMedia.type !== 'video') {
      setVideoTime(0);
      setVideoDuration(0);
      return;
    }
    const onUpdate = () => {
      setVideoTime(v.currentTime || 0);
      setVideoDuration(Number.isFinite(v.duration) ? v.duration : 0);
    };
    v.addEventListener('timeupdate', onUpdate);
    v.addEventListener('loadedmetadata', onUpdate);
    return () => {
      v.removeEventListener('timeupdate', onUpdate);
      v.removeEventListener('loadedmetadata', onUpdate);
    };
  }, [project.mainMedia.type, project.mainMedia.url]);

  // Playback timer
  useEffect(() => {
    if ((screen !== 'editor' && screen !== 'render') || !isPlaying) return;
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [screen, isPlaying]);

  // Audio volume sync
  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer) return;
    mixer.setVolumes({
      main: project.mainMedia.muted ? 0 : project.mainMedia.volume,
      pip: project.pipMedia.muted ? 0 : project.pipMedia.volume,
      bgm: project.audio.bgmType === 'none' ? 0 : project.audio.bgmVolume,
      vo: project.audio.voiceOverUrl ? project.audio.voiceOverVolume : 0,
    });
  }, [
    project.mainMedia.muted,
    project.mainMedia.volume,
    project.pipMedia.muted,
    project.pipMedia.volume,
    project.audio.bgmType,
    project.audio.bgmVolume,
    project.audio.voiceOverUrl,
    project.audio.voiceOverVolume,
  ]);

  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer) return;
    if (
      (screen === 'editor' || screen === 'render') &&
      isPlaying &&
      (project.audio.bgmType === 'builtin-breaking' || project.audio.bgmType === 'builtin-studio')
    ) {
      mixer.startBuiltinBgm(project.audio.bgmType);
    } else {
      mixer.stopBuiltinBgm();
    }
    return () => mixer.stopBuiltinBgm();
  }, [screen, isPlaying, project.audio.bgmType]);

  // Sync HTML media play/pause
  useEffect(() => {
    const mainV = mainVideoRef.current;
    const pipV = pipVideoRef.current;
    const introV = introVideoRef.current;
    const outroV = outroVideoRef.current;
    const bgmA = bgmAudioRef.current;
    const voA = voAudioRef.current;

    if ((screen === 'editor' || screen === 'render') && isPlaying) {
      if (project.mainMedia.type === 'video' && mainV?.src) void mainV.play().catch(() => {});
      if (project.pipMedia.enabled && project.pipMedia.type === 'video' && pipV?.src) {
        void pipV.play().catch(() => {});
      }
      if (project.introOutro?.introMediaType === 'video' && introV?.src) void introV.play().catch(() => {});
      if (project.introOutro?.outroMediaType === 'video' && outroV?.src) void outroV.play().catch(() => {});
      if (project.audio.bgmType === 'custom' && bgmA?.src) void bgmA.play().catch(() => {});
      if (project.audio.voiceOverUrl && voA?.src) void voA.play().catch(() => {});
    } else {
      mainV?.pause();
      if (project.pipMedia.type === 'video') pipV?.pause();
      introV?.pause();
      outroV?.pause();
      bgmA?.pause();
      voA?.pause();
    }
  }, [
    screen,
    isPlaying,
    project.mainMedia.type,
    project.mainMedia.url,
    project.pipMedia.enabled,
    project.pipMedia.type,
    project.pipMedia.url,
    project.audio.bgmType,
    project.audio.bgmUrl,
    project.audio.voiceOverUrl,
  ]);

  const renderSingleFrame = useCallback((now: number, advanceClock: boolean) => {
    const t0 = performance.now();
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const st = renderLoopStateRef.current;
    const baseDims = RESOLUTION_MAP[st.project.resolution] ?? { width: 1280, height: 720 };
    const dims = st.isExporting && exportOverrideDimsRef.current ? exportOverrideDimsRef.current : baseDims;
    if (canvas.width !== dims.width || canvas.height !== dims.height) {
      canvas.width = dims.width;
      canvas.height = dims.height;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return 0;

    if (advanceClock) {
      const dt = Math.max(0, Math.min(100, now - lastFrameAtRef.current));
      lastFrameAtRef.current = now;
      if (st.isPlaying || st.isExporting) {
        playheadMsRef.current += dt;
      }
    }

    const sources: RenderMediaSources = {
      mainImage: mainImageRef.current,
      slideshowImages: slideshowImagesRef.current,
      mainVideo: mainVideoRef.current,
      pipImage: pipImageRef.current,
      pipVideo: pipVideoRef.current,
      logoImage: logoImageRef.current,
      frameImage: frameImageRef.current,
      stickerImage: stickerImageRef.current,
      introImage: introImageRef.current,
      introVideo: introVideoRef.current,
      outroImage: outroImageRef.current,
      outroVideo: outroVideoRef.current,
      sequenceImages: sequenceImagesRef.current,
      templateStickerImages: templateStickerImagesRef.current,
    };

    const effectiveProject: NewsProjectState =
      st.remoteConfig?.forceWatermarkForFree && st.authPlan === 'free'
        ? {
            ...st.project,
            watermark: {
              ...st.project.watermark,
              customText:
                st.project.watermark.customText ||
                st.remoteConfig.freeWatermarkText ||
                'Samachar Banao Free',
              opacity: Math.max(0.75, st.project.watermark.opacity),
            },
          }
        : st.project;

    renderNewsFrame(
      ctx,
      effectiveProject,
      sources,
      playheadMsRef.current,
      st.isExporting ? null : st.selectedTarget,
      st.isExporting ? false : st.showSafeGuides,
      true,
      {
        totalDurationSec: st.isExporting ? exportTargetSecRef.current : null,
        forcePhase: st.isExporting ? null : previewPhaseRef.current,
        overrideDims: st.isExporting ? exportOverrideDimsRef.current : null,
      }
    );
    if (st.isExporting && exportVideoTrackRef.current?.requestFrame) {
      exportVideoTrackRef.current.requestFrame();
    }
    return performance.now() - t0;
  }, []);

  // Stable unified render loop while in editor or render studio
  useEffect(() => {
    if (screen !== 'editor' && screen !== 'render') return;
    let rafId = 0;
    let frameCount = 0;
    let frameTimeAccum = 0;
    let fpsWindowStart = performance.now();
    lastFrameAtRef.current = fpsWindowStart;
    nextExportFrameAtRef.current = fpsWindowStart;

    const drawLoop = (now: number) => {
      const st = renderLoopStateRef.current;
      if (st.isExporting) {
        const stepMs = 1000 / Math.max(12, exportTargetFpsRef.current);
        if (now >= nextExportFrameAtRef.current) {
          nextExportFrameAtRef.current = Math.max(now + stepMs * 0.5, nextExportFrameAtRef.current + stepMs);
          frameTimeAccum += renderSingleFrame(now, true);
          frameCount += 1;
        }
      } else {
        frameTimeAccum += renderSingleFrame(now, true);
        frameCount += 1;
      }
      if (now - fpsWindowStart >= 1000) {
        setRenderFps(Math.round((frameCount * 1000) / (now - fpsWindowStart)));
        setAvgFrameMs(frameCount > 0 ? frameTimeAccum / frameCount : 0);
        frameCount = 0;
        frameTimeAccum = 0;
        fpsWindowStart = now;
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(rafId);
  }, [screen, renderSingleFrame]);

  const ensureAudioConnected = useCallback(() => {
    if (!mixerRef.current) {
      mixerRef.current = new BroadcastAudioMixer();
    }
    const mixer = mixerRef.current;
    mixer.ensureContext();
    if (mainVideoRef.current) mixer.attachMediaElement(mainVideoRef.current, 'main');
    if (pipVideoRef.current && project.pipMedia.type !== 'camera') {
      mixer.attachMediaElement(pipVideoRef.current, 'pip');
    }
    if (bgmAudioRef.current) mixer.attachMediaElement(bgmAudioRef.current, 'bgm');
    if (voAudioRef.current) mixer.attachMediaElement(voAudioRef.current, 'vo');
    mixer.setVolumes({
      main: project.mainMedia.muted ? 0 : project.mainMedia.volume,
      pip: project.pipMedia.muted ? 0 : project.pipMedia.volume,
      bgm: project.audio.bgmType === 'none' ? 0 : project.audio.bgmVolume,
      vo: project.audio.voiceOverUrl ? project.audio.voiceOverVolume : 0,
    });
    return mixer;
  }, [project]);

  const syncStart = () => {
    ensureAudioConnected();
    playheadMsRef.current = 0;
    lastFrameAtRef.current = performance.now();
    if (mainVideoRef.current) {
      mainVideoRef.current.currentTime = 0;
      void mainVideoRef.current.play().catch(() => {});
    }
    if (pipVideoRef.current && project.pipMedia.type === 'video') {
      pipVideoRef.current.currentTime = 0;
      void pipVideoRef.current.play().catch(() => {});
    }
    if (bgmAudioRef.current && project.audio.bgmType === 'custom' && project.audio.bgmUrl) {
      bgmAudioRef.current.currentTime = 0;
      void bgmAudioRef.current.play().catch(() => {});
    }
    if (voAudioRef.current && project.audio.voiceOverUrl) {
      voAudioRef.current.currentTime = 0;
      void voAudioRef.current.play().catch(() => {});
    }
    if (introVideoRef.current && project.introOutro?.introMediaType === 'video') {
      introVideoRef.current.currentTime = 0;
      void introVideoRef.current.play().catch(() => {});
    }
    if (outroVideoRef.current && project.introOutro?.outroMediaType === 'video') {
      outroVideoRef.current.currentTime = 0;
      void outroVideoRef.current.play().catch(() => {});
    }
    setElapsedSeconds(0);
    setIsPlaying(true);
    if (project.audio.bgmType === 'builtin-breaking' || project.audio.bgmType === 'builtin-studio') {
      mixerRef.current?.startBuiltinBgm(project.audio.bgmType);
    }
  };

  const handleTogglePlay = () => {
    ensureAudioConnected();
    setIsPlaying((p) => !p);
  };

  const hydrateProject = useCallback((p: NewsProjectState): NewsProjectState => {
    const base = createProjectFromVariant();
    return {
      ...base,
      ...p,
      videoFilter: p.videoFilter ?? base.videoFilter,
      effects: { ...base.effects, ...p.effects },
      infoWidget: p.infoWidget ?? base.infoWidget,
      topBar: p.topBar ?? base.topBar,
      watermark: { ...base.watermark, ...p.watermark },
      mainMedia: { ...base.mainMedia, ...p.mainMedia },
      introOutro: { ...base.introOutro!, ...p.introOutro },
      templateSequence: p.templateSequence ?? [],
      sequenceEnabled: p.sequenceEnabled ?? false,
    };
  }, []);

  const handleOpenSavedProject = useCallback(
    (p: NewsProjectState) => {
      playheadMsRef.current = 0;
      resetProjectDocument(hydrateProject(p));
      setSelectedTarget(null);
      setScreen('editor');
    },
    [hydrateProject, resetProjectDocument]
  );

  const handleToggleFavourite = (id: string) => {
    setFavourites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(FAVS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleSelectVariant = (variant: ThemeVariantItem) => {
    const next = applyBrandDefaults(createProjectFromVariant(variant));
    const catSample = CATEGORY_SAMPLE_HEADLINES[themeView.title];
    if (catSample && screen === 'theme-detail') {
      next.category = themeView.title;
      next.topBar.text = catSample.top;
      next.headline.subtitle = catSample.top;
      next.headline.title = catSample.bottom;
      next.ticker.text = `${catSample.top} • ${catSample.bottom}`;
      next.audio.ttsScript = catSample.bottom;
    }
    if (!variant.autoGenerated && appLang !== 'en' && !variant.trendLanguage) {
      next.audio.ttsLang = langPack.ttsLang;
      next.headline.fontFamily = langPack.fontFamily;
    }
    playheadMsRef.current = 0;
    resetProjectDocument(next);
    setSelectedTarget(null);
    setElapsedSeconds(0);
    setIsPlaying(true);
    setScreen('editor');
  };

  const handleSaveProject = useCallback(() => {
    const updated = { ...project, updatedAt: Date.now() };
    const next = [updated, ...savedProjects.filter((p) => p.id !== updated.id)];
    setSavedProjects(next);
    try {
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
      showToast('Project saved');
    } catch {
      showToast('Storage full');
    }
  }, [project, savedProjects, showToast]);

  // Desktop / Windows keyboard shortcuts inside Editor
  useEffect(() => {
    if (screen !== 'editor') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !isTyping) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
          return;
        }
        if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
          e.preventDefault();
          handleRedo();
          return;
        }
      }
      if (e.code === 'Space' && !isTyping) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleSaveProject, handleUndo, handleRedo]);

  const handleDuplicateProject = (src: NewsProjectState) => {
    const copy: NewsProjectState = {
      ...src,
      id: `proj-${Date.now()}`,
      name: `${src.name} (Copy)`,
      updatedAt: Date.now(),
    };
    const next = [copy, ...savedProjects];
    setSavedProjects(next);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
    showToast('Project duplicated');
  };

  const handleDeleteProject = (id: string) => {
    const next = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(next);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
    showToast('Project removed');
  };

  const handleStartCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      cameraStreamRef.current = stream;
      if (pipVideoRef.current) {
        pipVideoRef.current.srcObject = stream;
        void pipVideoRef.current.play();
      }
      setCameraActive(true);
      updateProject((p) => ({
        ...p,
        pipMedia: {
          ...p.pipMedia,
          enabled: true,
          type: 'camera',
          url: null,
          name: 'Live Anchor Camera',
        },
      }));
      showToast('Camera connected');
    } catch {
      showToast('Camera permission denied');
    }
  };

  const handleStopCamera = () => {
    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    if (pipVideoRef.current) pipVideoRef.current.srcObject = null;
    setCameraActive(false);
  };

  const releaseExportResources = useCallback(() => {
    exportVideoTrackRef.current = null;
    if (wakeLockRef.current) {
      void wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  const stopExport = useCallback(() => {
    if (exportTimerRef.current) {
      clearInterval(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (exportPumpTimerRef.current) {
      clearInterval(exportPumpTimerRef.current);
      exportPumpTimerRef.current = null;
    }
    if (exporterRef.current && exporterRef.current.state !== 'inactive') {
      setIsFinalizingExport(true);
      try {
        exporterRef.current.requestData();
      } catch {
        // ignore if unsupported
      }
      exporterRef.current.stop();
    } else {
      releaseExportResources();
    }
    setIsExporting(false);
  }, [releaseExportResources]);

  const startExport = async (opts?: {
    durationSec?: number;
    fps?: 24 | 30 | 60;
    quality?: 'compact' | 'standard' | 'high';
    scale?: 'native' | 'fast-720p' | 'turbo-540p';
    includeAudio?: boolean;
  }) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      showToast('Canvas preview not ready');
      return;
    }

    const fps = opts?.fps ?? 24;
    exportTargetFpsRef.current = fps;
    const autoStopSec = opts?.durationSec;
    exportTargetSecRef.current = autoStopSec ?? null;
    previewPhaseRef.current = null;
    const scaleMode = opts?.scale ?? 'fast-720p';
    const includeAudio = opts?.includeAudio !== false;
    const bitrateMap = {
      compact: 2_500_000,
      standard: 4_500_000,
      high: 7_500_000,
    } as const;
    const videoBitsPerSecond = bitrateMap[opts?.quality ?? 'compact'];

    const mixer = ensureAudioConnected();
    if (includeAudio) {
      try {
        await mixer.ensureContext().resume();
      } catch {
        // ignore resume errors
      }
    }
    syncStart();

    // Acquire Screen Wake Lock during export so mobile CPU stays at full speed
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock?.request) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // wakeLock unsupported or denied
    }

    // Render natively at target resolution directly onto active canvas (no double-canvas copy!)
    const dims = RESOLUTION_MAP[project.resolution] ?? { width: 1280, height: 720 };
    let targetW = dims.width;
    let targetH = dims.height;
    if (scaleMode !== 'native') {
      const targetShort = scaleMode === 'turbo-540p' ? 540 : 720;
      const curShort = Math.min(dims.width, dims.height);
      if (curShort > targetShort) {
        const ratio = targetShort / curShort;
        targetW = Math.round((dims.width * ratio) / 2) * 2;
        targetH = Math.round((dims.height * ratio) / 2) * 2;
      }
    }
    exportOverrideDimsRef.current =
      targetW !== dims.width || targetH !== dims.height ? { width: targetW, height: targetH } : null;

    // Prefer deterministic manual push stream captureStream(0) + requestFrame() to avoid duplicate/dropped frames
    const probeStream = canvas.captureStream(0);
    const probeTrack = probeStream.getVideoTracks()[0] as
      | (MediaStreamTrack & { requestFrame?: () => void })
      | undefined;
    const supportsManualPush = typeof probeTrack?.requestFrame === 'function';
    let videoStream: MediaStream;
    if (supportsManualPush && probeTrack) {
      videoStream = probeStream;
      exportVideoTrackRef.current = probeTrack;
    } else {
      probeStream.getTracks().forEach((t) => t.stop());
      videoStream = canvas.captureStream(fps);
      exportVideoTrackRef.current = null;
    }

    nextExportFrameAtRef.current = performance.now();
    renderLoopStateRef.current = {
      ...renderLoopStateRef.current,
      isExporting: true,
      isPlaying: true,
    };
    renderSingleFrame(performance.now(), false);

    const mixedAudio = includeAudio ? mixer.getMixedStream() : null;
    const audioTracks = mixedAudio ? mixedAudio.getAudioTracks().filter((t) => t.readyState === 'live') : [];
    const combined = new MediaStream([...videoStream.getVideoTracks(), ...audioTracks]);

    const mimeCandidates = audioTracks.length > 0
      ? [
          { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
          { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
          { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
          { mime: 'video/webm', ext: 'webm' },
        ]
      : [
          { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
          { mime: 'video/webm;codecs=vp8', ext: 'webm' },
          { mime: 'video/webm;codecs=vp9', ext: 'webm' },
          { mime: 'video/webm', ext: 'webm' },
        ];
    const chosen = mimeCandidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) || {
      mime: '',
      ext: 'webm',
    };

    try {
      const recorderOptions: MediaRecorderOptions = { videoBitsPerSecond };
      if (chosen.mime) recorderOptions.mimeType = chosen.mime;
      if (audioTracks.length > 0) recorderOptions.audioBitsPerSecond = 128_000;
      const recorder = new MediaRecorder(combined, recorderOptions);

      exportChunksRef.current = [];
      renderStartedAtRef.current = performance.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) exportChunksRef.current.push(ev.data);
      };
      recorder.onerror = () => {
        exportOverrideDimsRef.current = null;
        releaseExportResources();
        setIsFinalizingExport(false);
        stopExport();
        showToast('Recording error occurred');
      };
      recorder.onstop = () => {
        videoStream.getTracks().forEach((t) => t.stop());
        exportOverrideDimsRef.current = null;
        releaseExportResources();
        setIsFinalizingExport(false);
        setIsPlaying(false);
        mixerRef.current?.stopBuiltinBgm();
        const elapsedWall = Math.max(
          1,
          Math.round((performance.now() - renderStartedAtRef.current) / 1000)
        );
        setLastRenderTookSec(elapsedWall);
        const blob = new Blob(exportChunksRef.current, { type: chosen.mime || 'video/webm' });
        const url = URL.createObjectURL(blob);
        exportedUrlRef.current = url;
        setExportedBlob(blob);
        setExportedUrl(url);
        setExportedExt(chosen.ext);
        setExportedSizeBytes(blob.size);
        setRenderHistory((prev) => {
          const item: RenderHistoryItem = {
            id: `rnd-${Date.now()}`,
            url,
            ext: chosen.ext,
            sizeBytes: blob.size,
            tookSec: elapsedWall,
            resolution: `${targetW}×${targetH}`,
            createdAt: Date.now(),
          };
          const kept = [item, ...prev].slice(0, 5);
          prev.slice(4).forEach((old) => URL.revokeObjectURL(old.url));
          return kept;
        });
        setSavedProjects((prev) => {
          const updatedDraft = { ...renderLoopStateRef.current.project, updatedAt: Date.now() };
          const nextList = [updatedDraft, ...prev.filter((p) => p.id !== updatedDraft.id)].slice(0, 30);
          try {
            localStorage.setItem(PROJECTS_KEY, JSON.stringify(nextList));
          } catch {
            // ignore storage limit
          }
          return nextList;
        });
        if (authToken) {
          void reportUserActivity(authToken, 'video_exported', `Exported ${project.name}`);
        }
        showToast(`Render complete (${(blob.size / (1024 * 1024)).toFixed(1)} MB)`);
      };

      exporterRef.current = recorder;
      recorder.start(250);
      if (exportVideoTrackRef.current?.requestFrame) {
        exportVideoTrackRef.current.requestFrame();
      }
      setIsFinalizingExport(false);
      setIsExporting(true);
      setExportSeconds(0);
      setExportTargetSeconds(autoStopSec ?? null);
      exportTimerRef.current = window.setInterval(() => setExportSeconds((s) => s + 1), 1000);
      // Background-tab watchdog ONLY: keeps export advancing if requestAnimationFrame pauses while tab is hidden
      const frameIntervalMs = Math.max(16, Math.round(1000 / fps));
      exportPumpTimerRef.current = window.setInterval(() => {
        if (!document.hidden) return;
        const now = performance.now();
        if (now - lastFrameAtRef.current >= frameIntervalMs * 1.25) {
          nextExportFrameAtRef.current = now + frameIntervalMs;
          renderSingleFrame(now, true);
        }
      }, frameIntervalMs);
      if (autoStopSec) {
        autoStopTimerRef.current = window.setTimeout(() => stopExport(), autoStopSec * 1000);
      }
    } catch {
      videoStream.getTracks().forEach((t) => t.stop());
      exportOverrideDimsRef.current = null;
      releaseExportResources();
      setIsFinalizingExport(false);
      showToast('Video recording unsupported in this browser');
    }
  };

  const handleTakeSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      const sources: RenderMediaSources = {
        mainImage: mainImageRef.current,
        slideshowImages: slideshowImagesRef.current,
        mainVideo: mainVideoRef.current,
        pipImage: pipImageRef.current,
        pipVideo: pipVideoRef.current,
        logoImage: logoImageRef.current,
        frameImage: frameImageRef.current,
        stickerImage: stickerImageRef.current,
        introImage: introImageRef.current,
        introVideo: introVideoRef.current,
        outroImage: outroImageRef.current,
        outroVideo: outroVideoRef.current,
        sequenceImages: sequenceImagesRef.current,
        templateStickerImages: templateStickerImagesRef.current,
      };
      const effectiveProject: NewsProjectState =
        remoteConfig?.forceWatermarkForFree && authUser?.plan === 'free'
          ? {
              ...project,
              watermark: {
                ...project.watermark,
                customText:
                  project.watermark.customText || remoteConfig.freeWatermarkText || 'Samachar Banao Free',
                opacity: Math.max(0.75, project.watermark.opacity),
              },
            }
          : project;
      renderNewsFrame(ctx, effectiveProject, sources, playheadMsRef.current || 3000, null, false, false);
    }
    const link = document.createElement('a');
    link.download = `samachar-banao-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Thumbnail saved');
  };

  const handleShareExport = async () => {
    if (!exportedBlob) return;
    const file = new File([exportedBlob], `samachar-banao.${exportedExt}`, { type: exportedBlob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: project.headline.title,
          files: [file],
        });
      } catch {
        // cancelled
      }
    } else {
      showToast('Use Download to save video');
    }
  };

  // Browser / Android back button navigation history
  useEffect(() => {
    try {
      window.history.replaceState({ nbScreen: screenRef.current }, '');
    } catch {
      // ignore in restricted protocols
    }
    const onPopState = (ev: PopStateEvent) => {
      if (showDrawer) {
        setShowDrawer(false);
        return;
      }
      if (showBrandModal) {
        setShowBrandModal(false);
        return;
      }
      const targetScreen = (ev.state as { nbScreen?: AppScreen } | null)?.nbScreen;
      const fallback: AppScreen =
        screenRef.current === 'render'
          ? 'editor'
          : 'home';
      const next = targetScreen || fallback;
      isPopNavRef.current = true;
      if (screenRef.current === 'render' && next !== 'render') {
        stopExport();
      }
      setScreen(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [showDrawer, showBrandModal, stopExport]);

  useEffect(() => {
    if (isPopNavRef.current) {
      isPopNavRef.current = false;
      return;
    }
    try {
      const currState = window.history.state as { nbScreen?: AppScreen } | null;
      if (currState?.nbScreen !== screen) {
        window.history.pushState({ nbScreen: screen }, '');
      }
    } catch {
      // ignore in restricted protocols
    }
  }, [screen]);

  const showHomeTabs = screen === 'home' || screen === 'projects' || screen === 'favourites' || screen === 'frames';

  const handleLogout = () => {
    setAuthToken(null);
    setAuthTokenState(null);
    setAuthUser(null);
    setShowDrawer(false);
    setScreen('home');
  };

  if (authChecking) {
    return (
      <div className="app-shell" style={{ justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <div className="ui-card" style={{ textAlign: 'center', padding: 24 }}>
          <div
            style={{
              width: 112,
              height: 52,
              margin: '0 auto 10px',
              borderRadius: 10,
              background: '#040a14',
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src="./brand-logo.jpg"
              alt="Samachar Banao"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>Samachar Banao</div>
          <div style={{ fontSize: 13, color: '#6e6367' }}>Connecting to studio server...</div>
        </div>
      </div>
    );
  }

  if (!authToken || !authUser || remoteConfig?.maintenanceMode) {
    return (
      <LoginScreen
        appConfig={remoteConfig}
        initialNotice={authNotice}
        onAuthenticated={(tok, user, cfg) => {
          setAuthToken(tok);
          setAuthTokenState(tok);
          setAuthUser(user);
          setCachedAuthUser(user);
          setRemoteConfig(cfg);
          setCachedAppConfig(cfg);
          setAuthNotice(null);
          void runTemplateSync(true);
        }}
      />
    );
  }

  return (
    <div className={`app-shell ${screen === 'editor' || screen === 'render' ? 'editor-wide' : ''}`}>
      {/* Hidden DOM media elements for canvas + WebAudio */}
      <video
        ref={mainVideoRef}
        src={project.mainMedia.type === 'video' ? project.mainMedia.url ?? undefined : undefined}
        loop
        playsInline
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />
      <video
        ref={pipVideoRef}
        src={project.pipMedia.type === 'video' ? project.pipMedia.url ?? undefined : undefined}
        loop
        playsInline
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />
      <video
        ref={introVideoRef}
        src={
          project.introOutro?.introMediaType === 'video'
            ? project.introOutro.introMediaUrl ?? undefined
            : undefined
        }
        loop
        muted
        playsInline
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />
      <video
        ref={outroVideoRef}
        src={
          project.introOutro?.outroMediaType === 'video'
            ? project.introOutro.outroMediaUrl ?? undefined
            : undefined
        }
        loop
        muted
        playsInline
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />
      <audio
        ref={bgmAudioRef}
        src={project.audio.bgmType === 'custom' ? project.audio.bgmUrl ?? undefined : undefined}
        loop
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />
      <audio
        ref={voAudioRef}
        src={project.audio.voiceOverUrl ?? undefined}
        crossOrigin="anonymous"
        style={{ display: 'none' }}
      />

      {screen !== 'editor' && screen !== 'render' && (
        <div className="studio-shell-body">
          <aside className="desktop-sidebar">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="sidebar-brand">
                <div
                  className="sidebar-brand-mark"
                  style={{
                    width: 58,
                    height: 36,
                    background: '#040a14',
                    padding: 3,
                    overflow: 'hidden',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                  }}
                >
                  <img
                    src="./brand-logo.jpg"
                    alt="Samachar Banao"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.2 }}>Samachar Banao</div>
                  <div style={{ fontSize: 11, color: '#6e6367' }}>Broadcast Video Studio</div>
                </div>
              </div>

              <button
                type="button"
                className="sidebar-create-btn"
                onClick={() => {
                  resetProjectDocument(applyBrandDefaults(createProjectFromVariant()));
                  setElapsedSeconds(0);
                  setIsPlaying(true);
                  setScreen('editor');
                }}
              >
                <Plus size={18} /> Create New Bulletin
              </button>

              <nav className="sidebar-nav-list">
                <button
                  type="button"
                  className={`sidebar-nav-btn ${screen === 'home' ? 'active' : ''}`}
                  onClick={() => setScreen('home')}
                >
                  <Home size={18} />
                  <span>{langPack.ui.homeNav}</span>
                </button>
                <button
                  type="button"
                  className={`sidebar-nav-btn ${screen === 'projects' ? 'active' : ''}`}
                  onClick={() => setScreen('projects')}
                >
                  <Folder size={18} />
                  <span>{langPack.ui.projectsNav} ({savedProjects.length})</span>
                </button>
                <button
                  type="button"
                  className={`sidebar-nav-btn ${screen === 'favourites' ? 'active' : ''}`}
                  onClick={() => setScreen('favourites')}
                >
                  <Heart size={18} />
                  <span>{langPack.ui.favouritesNav} ({favourites.length})</span>
                </button>
                <button
                  type="button"
                  className={`sidebar-nav-btn ${screen === 'frames' ? 'active' : ''}`}
                  onClick={() => setScreen('frames')}
                >
                  <LayoutGrid size={18} />
                  <span>{langPack.ui.framesNav}</span>
                </button>
                <button
                  type="button"
                  className={`sidebar-nav-btn ${screen === 'theme-detail' ? 'active' : ''}`}
                  onClick={() => {
                    setThemeView({ id: 'theme-41', title: 'Theme-41' });
                    setScreen('theme-detail');
                  }}
                >
                  <Sparkles size={18} />
                  <span>Theme-41 Layouts</span>
                </button>
              </nav>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  background: '#faf4f6',
                  border: '1px solid var(--border)',
                  borderRadius: 11,
                  padding: '10px 11px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div style={{ fontWeight: 800, fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {authUser.name}
                  </div>
                  <span
                    style={{
                      background: authUser.plan === 'pro' ? '#facc15' : '#e2e8f0',
                      color: '#111827',
                      fontSize: 9.5,
                      fontWeight: 900,
                      padding: '2px 6px',
                      borderRadius: 999,
                      flexShrink: 0,
                    }}
                  >
                    {authUser.plan.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: '#6e6367', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {authUser.email}
                </div>
              </div>

              <button
                type="button"
                className="ui-btn"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => {
                  setBrandDraft({
                    ...createProjectFromVariant().channel,
                    ...loadSavedBrandDefaults(),
                  });
                  setShowBrandModal(true);
                }}
              >
                {brandDraft.logoUrl ? (
                  <img
                    src={brandDraft.logoUrl}
                    alt=""
                    style={{
                      width: 32,
                      height: 18,
                      borderRadius: 4,
                      background: '#040a14',
                      objectFit: 'contain',
                      padding: 1,
                    }}
                  />
                ) : (
                  <ImageIcon size={15} color="#881d38" />
                )}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {brandDraft.name || 'Default Channel & Logo'}
                </span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#6e6367' }}>Language</span>
                <select
                  aria-label="App Language"
                  className="lang-select-pill"
                  style={{ flex: 1 }}
                  value={appLang}
                  onChange={(e) => handleChangeAppLang(e.target.value as AppLanguageCode)}
                >
                  {ALL_LANGUAGE_CODES.map((code) => (
                    <option key={code} value={code}>
                      {LANGUAGE_PACKS[code].nativeName}
                    </option>
                  ))}
                </select>
              </div>

              <button type="button" className="ui-btn" style={{ width: '100%' }} onClick={() => setShowDrawer(true)}>
                <Settings size={15} /> Studio Settings & Sync
              </button>
            </div>
          </aside>

          <main className="main-stage">
            {screen === 'home' && (
              <HomeScreen
                categories={categories}
                collections={collections}
                variants={variants}
                favourites={favourites}
                recentProject={savedProjects[0] ?? null}
                lastSyncedAt={remoteFeed?.lastSyncedAt ?? null}
                isSyncingTemplates={isSyncingTemplates}
                updateAvailable={updateAvailable}
                announcementText={
                  remoteConfig?.announcementEnabled ? remoteConfig.announcementText : null
                }
                announcementColor={remoteConfig?.announcementColor}
                userName={authUser.name}
                appLang={appLang}
                onChangeAppLang={handleChangeAppLang}
                defaultBrandName={brandDraft.name}
                defaultBrandLogo={brandDraft.logoUrl}
                onOpenBrandDefaults={() => {
                  setBrandDraft({
                    ...createProjectFromVariant().channel,
                    ...loadSavedBrandDefaults(),
                  });
                  setShowBrandModal(true);
                }}
                onSyncTemplates={() => void runTemplateSync(true)}
                onApplyAppUpdate={() => void applyAppUpdate(remoteLiveUrl, remoteBuildId)}
                onResumeProject={handleOpenSavedProject}
                onCreateQuick={(ratio) => {
                  playheadMsRef.current = 0;
                  const next = applyBrandDefaults(createProjectFromVariant());
                  const res =
                    ratio === '9:16' || ratio === '4:5'
                      ? '720x1280'
                      : ratio === '1:1'
                        ? '1080x1080'
                        : '1280x720';
                  next.resolution = res;
                  next.aspectRatio = ratio;
                  next.topBar.text = langPack.defaultTopHeadline;
                  next.headline.badgeLabel = langPack.breakingBadge;
                  next.headline.title = langPack.defaultBottomHeadline;
                  next.headline.subtitle = langPack.defaultTopHeadline;
                  next.headline.fontFamily = langPack.fontFamily;
                  next.ticker.text = `${langPack.defaultTopHeadline} • ${langPack.defaultBottomHeadline} • ${langPack.tickerSuffix}`;
                  next.ticker.labelText = langPack.breakingBadge;
                  next.audio.ttsLang = langPack.ttsLang;
                  next.audio.ttsScript = langPack.defaultBottomHeadline;
                  resetProjectDocument(next);
                  setSelectedTarget(null);
                  setElapsedSeconds(0);
                  setIsPlaying(true);
                  setScreen('editor');
                }}
                onToggleFavourite={handleToggleFavourite}
                onOpenTheme={(id, title) => {
                  setThemeView({ id, title });
                  setScreen('theme-detail');
                }}
                onSelectVariant={handleSelectVariant}
                onOpenDrawer={() => setShowDrawer(true)}
              />
            )}

            {screen === 'theme-detail' && (
              <ThemeDetailScreen
                themeId={themeView.id}
                title={themeView.title}
                variants={variants}
                favourites={favourites}
                onBack={() => setScreen('home')}
                onToggleFavourite={handleToggleFavourite}
                onSelectVariant={handleSelectVariant}
              />
            )}

            {screen === 'projects' && (
              <ProjectsScreen
                projects={savedProjects}
                onOpenProject={handleOpenSavedProject}
                onDuplicateProject={handleDuplicateProject}
                onDeleteProject={handleDeleteProject}
                onCreateNew={() => {
                  resetProjectDocument(applyBrandDefaults(createProjectFromVariant()));
                  setScreen('editor');
                }}
                onOpenDrawer={() => setShowDrawer(true)}
              />
            )}

            {screen === 'favourites' && (
              <FavouritesScreen
                variants={variants}
                favourites={favourites}
                onToggleFavourite={handleToggleFavourite}
                onSelectVariant={handleSelectVariant}
                onOpenDrawer={() => setShowDrawer(true)}
              />
            )}

            {screen === 'frames' && (
              <MyFramesScreen
                frames={customFrames}
                adminFrameVariants={variants.filter((v) => Boolean(v.frameOverlayUrl))}
                isAdmin={authUser.role === 'admin'}
                onUploadFrame={(file) => {
                  if (authUser.role !== 'admin') {
                    showToast('Only Admin can add new templates & frames');
                    return;
                  }
                  void (async () => {
                    const { zones, dataUrl } = await detectTemplateZonesFromImage(file);
                    const id = `fr-${Date.now()}`;
                    const item: CustomFrameItem = {
                      id,
                      name: file.name,
                      url: dataUrl,
                      customZones: zones,
                      createdAt: Date.now(),
                    };
                    setCustomFrames((prev) => [item, ...prev]);
                    setPendingZoneCheck({
                      title: `Verify Detected Zones — ${file.name}`,
                      frameUrl: dataUrl,
                      initialZones: zones,
                      onApply: (verifiedZones) => {
                        setCustomFrames((prev) =>
                          prev.map((f) => (f.id === id ? { ...f, customZones: verifiedZones } : f))
                        );
                        setPendingZoneCheck(null);
                        showToast('Custom frame zones verified & saved!');
                      },
                    });
                  })();
                }}
                onUseFrame={(fr) => {
                  const next = applyBrandDefaults(createProjectFromVariant());
                  next.frameOverlayUrl = fr.url;
                  next.customZones = fr.customZones ?? null;
                  resetProjectDocument(next);
                  setScreen('editor');
                }}
                onUseAdminVariant={handleSelectVariant}
                onDeleteFrame={(id) => {
                  if (authUser.role !== 'admin') return;
                  setCustomFrames((prev) => prev.filter((f) => f.id !== id));
                }}
                onOpenDrawer={() => setShowDrawer(true)}
              />
            )}
          </main>
        </div>
      )}

      {screen === 'editor' && (
        <EditorScreen
          project={project}
          canvasRef={canvasRef}
          selectedTarget={selectedTarget}
          onSelectTarget={setSelectedTarget}
          showSafeGuides={showSafeGuides}
          onToggleSafeGuides={() => setShowSafeGuides((v) => !v)}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          isPlaying={isPlaying}
          elapsedSeconds={elapsedSeconds}
          videoTime={videoTime}
          videoDuration={videoDuration}
          onSeekMainVideo={(sec) => {
            if (mainVideoRef.current) {
              mainVideoRef.current.currentTime = sec;
              setVideoTime(sec);
            }
          }}
          cameraActive={cameraActive}
          isExporting={isExporting}
          isFinalizingExport={isFinalizingExport}
          exportSeconds={exportSeconds}
          exportTargetSeconds={exportTargetSeconds}
          exportedUrl={exportedUrl}
          exportedExt={exportedExt}
          exportedSizeBytes={exportedSizeBytes}
          renderFps={renderFps}
          onBack={() => {
            if (isExporting) stopExport();
            setScreen('home');
          }}
          onChange={updateProject}
          onTogglePlay={handleTogglePlay}
          onSyncStart={syncStart}
          onSaveProject={handleSaveProject}
          onSaveBrandDefaults={handleSaveBrandDefaults}
          onPlaySfx={(kind) => {
            const mixer = ensureAudioConnected();
            mixer.playSfx(kind);
          }}
          onStartCamera={handleStartCamera}
          onStopCamera={handleStopCamera}
          onStartExport={(opts) => void startExport(opts)}
          onStopExport={stopExport}
          onPreviewPhase={(phase) => {
            if (previewPhaseTimerRef.current) clearTimeout(previewPhaseTimerRef.current);
            previewPhaseRef.current = phase;
            if (phase) {
              if (phase === 'intro' && introVideoRef.current) {
                introVideoRef.current.currentTime = 0;
                void introVideoRef.current.play().catch(() => {});
              }
              if (phase === 'outro' && outroVideoRef.current) {
                outroVideoRef.current.currentTime = 0;
                void outroVideoRef.current.play().catch(() => {});
              }
              previewPhaseTimerRef.current = window.setTimeout(() => {
                previewPhaseRef.current = null;
              }, 3500);
            }
          }}
          onTakeSnapshot={handleTakeSnapshot}
          onShareExport={handleShareExport}
          onOpenRenderScreen={() => {
            setIsPlaying(true);
            setScreen('render');
          }}
          variants={variants}
          categories={categories}
          favourites={favourites}
          customFrames={customFrames}
          isAdmin={authUser.role === 'admin'}
          appLang={appLang}
          onToggleFavourite={handleToggleFavourite}
        />
      )}

      {screen === 'render' && (
        <RenderScreen
          project={project}
          canvasRef={canvasRef}
          videoDuration={videoDuration}
          isExporting={isExporting}
          isFinalizingExport={isFinalizingExport}
          exportSeconds={exportSeconds}
          exportTargetSeconds={exportTargetSeconds}
          exportedUrl={exportedUrl}
          exportedExt={exportedExt}
          exportedSizeBytes={exportedSizeBytes}
          renderFps={renderFps}
          avgFrameMs={avgFrameMs}
          lastRenderTookSec={lastRenderTookSec}
          renderHistory={renderHistory}
          onBackToEditor={() => {
            if (isExporting) stopExport();
            setScreen('editor');
          }}
          onStartExport={(opts) => void startExport(opts)}
          onStopExport={stopExport}
          onTakeSnapshot={handleTakeSnapshot}
          onShareExport={handleShareExport}
        />
      )}

      {/* Home Bottom Nav with Floating + Create Button (Screenshot 3) */}
      {showHomeTabs && (
        <nav className="home-bottom-nav">
          <button
            type="button"
            className={`home-nav-item ${screen === 'home' ? 'active' : ''}`}
            onClick={() => setScreen('home')}
          >
            <Home size={20} />
            <span>Home</span>
          </button>

          <button
            type="button"
            className={`home-nav-item ${screen === 'projects' ? 'active' : ''}`}
            onClick={() => setScreen('projects')}
          >
            <Folder size={20} />
            <span>Projects</span>
          </button>

          <button
            type="button"
            className="create-fab-wrap"
            onClick={() => {
              resetProjectDocument(applyBrandDefaults(createProjectFromVariant()));
              setElapsedSeconds(0);
              setIsPlaying(true);
              setScreen('editor');
            }}
          >
            <span className="create-fab">
              <Plus size={22} />
            </span>
            <span>Create</span>
          </button>

          <button
            type="button"
            className={`home-nav-item ${screen === 'favourites' ? 'active' : ''}`}
            onClick={() => setScreen('favourites')}
          >
            <Heart size={20} />
            <span>Favourites</span>
          </button>

          <button
            type="button"
            className={`home-nav-item ${screen === 'frames' ? 'active' : ''}`}
            onClick={() => setScreen('frames')}
          >
            <LayoutGrid size={20} />
            <span>My Frames</span>
          </button>
        </nav>
      )}

      {/* Side Menu Drawer */}
      {showDrawer && (
        <div className="modal-backdrop" onClick={() => setShowDrawer(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ui-card-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <img
                  src="./brand-logo.jpg"
                  alt=""
                  style={{
                    width: 44,
                    height: 22,
                    borderRadius: 5,
                    background: '#040a14',
                    objectFit: 'contain',
                    padding: 2,
                  }}
                />
                Samachar Banao — Studio
              </span>
              <button type="button" className="icon-btn" onClick={() => setShowDrawer(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="ui-card" style={{ background: '#f8ecef', borderColor: '#e2cdd4' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    {authUser.name}{' '}
                    <span
                      style={{
                        background: authUser.plan === 'pro' ? '#facc15' : '#e2e8f0',
                        color: '#111827',
                        fontSize: 10,
                        fontWeight: 900,
                        padding: '2px 7px',
                        borderRadius: 999,
                      }}
                    >
                      {authUser.plan.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#5d5155' }}>{authUser.email}</div>
                  <div style={{ fontSize: 10.5, color: '#6e6367', marginTop: 2 }}>
                    Server: {getApiBaseUrl()}
                  </div>
                </div>
                <button type="button" className="ui-btn" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </div>
            <div className="ui-card">
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Language / भाषा / ભાષા</div>
              <select
                className="field-select"
                value={appLang}
                onChange={(e) => handleChangeAppLang(e.target.value as AppLanguageCode)}
                style={{ width: '100%' }}
              >
                {ALL_LANGUAGE_CODES.map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_PACKS[code].nativeName} ({code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
            <div className="ui-card">
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Quick Actions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  className="ui-btn primary"
                  onClick={() => {
                    setShowDrawer(false);
                    resetProjectDocument(applyBrandDefaults(createProjectFromVariant()));
                    setScreen('editor');
                  }}
                >
                  + Create New News Video
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  onClick={() => {
                    setShowDrawer(false);
                    setBrandDraft({
                      ...createProjectFromVariant().channel,
                      ...loadSavedBrandDefaults(),
                    });
                    setShowBrandModal(true);
                  }}
                >
                  <ImageIcon size={15} /> Set Default Channel Logo & Name
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  onClick={() => {
                    setShowDrawer(false);
                    setThemeView({ id: 'theme-41', title: 'Theme-41' });
                    setScreen('theme-detail');
                  }}
                >
                  Browse Theme-41 (8 Layouts)
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  onClick={() => {
                    setShowDrawer(false);
                    setScreen('frames');
                  }}
                >
                  {authUser.role === 'admin' ? 'Manage Custom Frames' : 'Studio Frames'}
                </button>
                {authUser.role === 'admin' && (
                  <button
                    type="button"
                    className="ui-btn primary"
                    style={{ background: '#6d28d9' }}
                    onClick={() => window.open(getApiBaseUrl(), '_blank')}
                  >
                    Open Admin Template Studio
                  </button>
                )}
                <button type="button" className="ui-btn" onClick={handleExportProjectsBackup}>
                  Export Projects Backup (.json)
                </button>
                <label className="ui-btn" style={{ cursor: 'pointer' }}>
                  Import Backup (.json)
                  <input
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImportProjectsBackup(f);
                      setShowDrawer(false);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="ui-card">
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6 }}>
                Direct App & Template Updates
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 12 }}>Auto-Update App Directly (No APK)</span>
                <input
                  type="checkbox"
                  checked={autoOtaEnabled}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setAutoOtaEnabled(val);
                    localStorage.setItem(AUTO_OTA_KEY, String(val));
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <button
                  type="button"
                  className="ui-btn"
                  onClick={() => void runAppUpdateCheck(true)}
                >
                  Check App Update
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  onClick={() => void runTemplateSync(true)}
                >
                  Refresh Templates (1h)
                </button>
              </div>
              <div style={{ fontSize: 11, color: '#6e6367' }}>
                Build: {getLocalBuildId().slice(0, 16) || 'dev'} • Templates sync every 1 hour
              </div>
            </div>
            <div className="ui-card" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>
                Windows & Desktop Shortcuts
              </div>
              <div style={{ fontSize: 11.5, color: '#6e6367', lineHeight: 1.5 }}>
                Space: Play/Pause • Ctrl+Z: Undo • Ctrl+Y: Redo • Ctrl+S: Save Draft
              </div>
            </div>
          </div>
        </div>
      )}

      {showBrandModal && (
        <div className="modal-backdrop" onClick={() => setShowBrandModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ui-card-title">
              <span>Default Channel Logo & Name</span>
              <button type="button" className="icon-btn" onClick={() => setShowBrandModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="ui-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 12,
                  background: brandDraft.logoBg || '#881d38',
                  display: 'grid',
                  placeItems: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                  border: '2px solid #e5dbe0',
                }}
              >
                {brandDraft.logoUrl ? (
                  <img
                    src={brandDraft.logoUrl}
                    alt="Channel Logo"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <span style={{ color: '#fff', fontWeight: 900, fontSize: 13 }}>LOGO</span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14.5 }}>
                  {brandDraft.name || 'Samachar Banao'}
                </div>
                <div style={{ fontSize: 12, color: '#6e6367', marginBottom: 6 }}>
                  Auto-applied to every template & new bulletin
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <label className="maroon-pill-btn" style={{ cursor: 'pointer', fontSize: 11.5 }}>
                    <ImageIcon size={13} /> Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await imageSourceToDataUrl(f, 240);
                        if (dataUrl) {
                          setBrandDraft((d) => ({ ...d, logoUrl: dataUrl }));
                        } else {
                          showToast('Could not read logo image');
                        }
                      }}
                    />
                  </label>
                  {brandDraft.logoUrl && (
                    <button
                      type="button"
                      className="ui-pill"
                      onClick={() => setBrandDraft((d) => ({ ...d, logoUrl: null }))}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="ui-card">
              <div className="ui-grid-2">
                <div className="ui-field">
                  <label>Default Channel Name</label>
                  <input
                    type="text"
                    value={brandDraft.name}
                    placeholder="e.g. Aaj Ki Khabar"
                    onChange={(e) => setBrandDraft((d) => ({ ...d, name: e.target.value }))}
                  />
                </div>
                <div className="ui-field">
                  <label>Default Location / City</label>
                  <input
                    type="text"
                    value={brandDraft.location}
                    placeholder="e.g. NEW DELHI"
                    onChange={(e) => setBrandDraft((d) => ({ ...d, location: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ui-grid-2">
                <div className="ui-field">
                  <label>Logo Position</label>
                  <select
                    value={brandDraft.logoPosition}
                    onChange={(e) =>
                      setBrandDraft((d) => ({
                        ...d,
                        logoPosition: e.target.value as 'top-left' | 'top-right',
                      }))
                    }
                  >
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
                <div className="ui-field">
                  <label>Live Badge Text</label>
                  <input
                    type="text"
                    value={brandDraft.badgeText}
                    onChange={(e) => setBrandDraft((d) => ({ ...d, badgeText: e.target.value }))}
                  />
                </div>
              </div>

              <div className="ui-grid-2">
                <div className="ui-field" style={{ marginBottom: 0 }}>
                  <label>Logo Box Bg</label>
                  <input
                    type="color"
                    value={brandDraft.logoBg}
                    onChange={(e) => setBrandDraft((d) => ({ ...d, logoBg: e.target.value }))}
                  />
                </div>
                <div className="ui-field" style={{ marginBottom: 0 }}>
                  <label>Live Pill Bg</label>
                  <input
                    type="color"
                    value={brandDraft.badgeBg}
                    onChange={(e) => setBrandDraft((d) => ({ ...d, badgeBg: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
                padding: '0 4px',
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Apply to active studio draft</span>
              <input
                type="checkbox"
                checked={applyBrandToCurrent}
                onChange={(e) => setApplyBrandToCurrent(e.target.checked)}
              />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="ui-btn primary"
                style={{ flex: 1 }}
                onClick={() => {
                  void persistBrandChannel(brandDraft, applyBrandToCurrent);
                  setShowBrandModal(false);
                }}
              >
                Save Default Branding
              </button>
              <button
                type="button"
                className="ui-btn"
                onClick={() => {
                  localStorage.removeItem(BRAND_DEFAULTS_KEY);
                  const reset = createProjectFromVariant().channel;
                  setBrandDraft(reset);
                  showToast('Channel defaults cleared');
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingZoneCheck && (
        <ZoneCheckModal
          title={pendingZoneCheck.title}
          frameUrl={pendingZoneCheck.frameUrl}
          initialZones={pendingZoneCheck.initialZones}
          onConfirm={pendingZoneCheck.onApply}
          onCancel={() => setPendingZoneCheck(null)}
        />
      )}

      {toast && <div className="toast-pill">{toast}</div>}
    </div>
  );
}
