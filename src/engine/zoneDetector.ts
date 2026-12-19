import { CustomZoneLayout, PercentBox } from '../types';

interface ComponentBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  area: number;
}

function clampPct(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val * 10) / 10));
}

function findConnectedComponents(
  mask: Uint8Array,
  w: number,
  h: number,
  minPixels: number
): ComponentBox[] {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const results: ComponentBox[] = [];

  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || visited[start]) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;

    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    let area = 0;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0) {
        const n = idx - 1;
        if (mask[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x + 1 < w) {
        const n = idx + 1;
        if (mask[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - w;
        if (mask[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y + 1 < h) {
        const n = idx + w;
        if (mask[n] && !visited[n]) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (area >= minPixels) {
      results.push({ minX, minY, maxX, maxY, area });
    }
  }

  results.sort((a, b) => b.area - a.area);
  return results;
}

function toPercentBox(c: ComponentBox, w: number, h: number): PercentBox {
  const bx = clampPct((c.minX / w) * 100);
  const by = clampPct((c.minY / h) * 100);
  const bw = clampPct(((c.maxX - c.minX + 1) / w) * 100, 4, 100 - bx);
  const bh = clampPct(((c.maxY - c.minY + 1) / h) * 100, 4, 100 - by);
  return { x: bx, y: by, w: bw, h: bh };
}

function deriveTextBarsFromStage(mainMedia: PercentBox): {
  topBar: PercentBox;
  lowerHeadline: PercentBox;
  ticker: PercentBox;
} {
  const topSpace = mainMedia.y;
  const topBar: PercentBox =
    topSpace >= 6
      ? { x: 0, y: 0, w: 100, h: clampPct(Math.min(14, topSpace), 6, 15) }
      : { x: 0, y: 0, w: 100, h: 8 };

  const bottomStart = mainMedia.y + mainMedia.h;
  const bottomSpace = 100 - bottomStart;

  if (bottomSpace >= 14) {
    const hlH = clampPct(bottomSpace * 0.54, 6, 15);
    const tickH = clampPct(bottomSpace - hlH - 1, 5, 11);
    return {
      topBar,
      lowerHeadline: { x: 2, y: clampPct(bottomStart + 0.5), w: 96, h: hlH },
      ticker: { x: 0, y: clampPct(100 - tickH), w: 100, h: tickH },
    };
  }

  if (bottomSpace >= 7) {
    return {
      topBar,
      lowerHeadline: { x: 2, y: clampPct(bottomStart), w: 96, h: clampPct(bottomSpace, 6, 12) },
      ticker: { x: 0, y: 92, w: 100, h: 8 },
    };
  }

  return {
    topBar,
    lowerHeadline: { x: 2, y: 81, w: 96, h: 10 },
    ticker: { x: 0, y: 92, w: 100, h: 8 },
  };
}

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load frame image'));
    img.src = src;
  });
}

export async function fileToCompactDataUrl(file: File, maxDim = 1280): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return objectUrl;
    ctx.drawImage(img, 0, 0, w, h);
    // Preserve transparency with PNG for PNG uploads; WebP/JPEG otherwise
    const mime = file.type === 'image/png' ? 'image/png' : 'image/webp';
    return canvas.toDataURL(mime, 0.9);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function detectTemplateZonesFromImage(
  src: string | File
): Promise<{ zones: CustomZoneLayout; dataUrl: string; width: number; height: number }> {
  let dataUrl: string;
  if (typeof src === 'string') {
    dataUrl = src;
  } else {
    dataUrl = await fileToCompactDataUrl(src, 1280);
  }

  const img = await loadImageElement(dataUrl);
  const natW = img.naturalWidth || 1280;
  const natH = img.naturalHeight || 720;

  const sampleW = 200;
  const sampleH = Math.max(80, Math.round((sampleW * natH) / Math.max(1, natW)));
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const ctx = c.getContext('2d', { willReadFrequently: true });

  const fallbackMain: PercentBox = { x: 4, y: 12, w: 92, h: 66 };
  if (!ctx) {
    const bars = deriveTextBarsFromStage(fallbackMain);
    return {
      width: natW,
      height: natH,
      dataUrl,
      zones: {
        detectionMethod: 'auto-fallback',
        verified: false,
        chromaGreenCutout: false,
        mainMedia: fallbackMain,
        pipMedia: null,
        ...bars,
      },
    };
  }

  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
  const totalPixels = sampleW * sampleH;
  const minMainPixels = Math.round(totalPixels * 0.055);
  const minPipPixels = Math.round(totalPixels * 0.015);

  const alphaMask = new Uint8Array(totalPixels);
  const greenMask = new Uint8Array(totalPixels);
  const darkMask = new Uint8Array(totalPixels);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a < 45) {
      alphaMask[p] = 1;
    } else {
      if (g >= 135 && g - r >= 42 && g - b >= 42) {
        greenMask[p] = 1;
      }
      if (r <= 28 && g <= 28 && b <= 28) {
        darkMask[p] = 1;
      }
    }
  }

  // Pass 1: Transparent PNG cutout windows
  const alphaBoxes = findConnectedComponents(alphaMask, sampleW, sampleH, minPipPixels);
  const primaryAlpha = alphaBoxes.find((b) => b.area >= minMainPixels && b.area <= totalPixels * 0.92);
  if (primaryAlpha) {
    const mainMedia = toPercentBox(primaryAlpha, sampleW, sampleH);
    const secondAlpha = alphaBoxes.find((b) => b !== primaryAlpha && b.area >= minPipPixels);
    const pipMedia = secondAlpha ? toPercentBox(secondAlpha, sampleW, sampleH) : null;
    const bars = deriveTextBarsFromStage(mainMedia);
    return {
      width: natW,
      height: natH,
      dataUrl,
      zones: {
        detectionMethod: 'auto-alpha',
        verified: false,
        chromaGreenCutout: false,
        mainMedia,
        pipMedia,
        ...bars,
      },
    };
  }

  // Pass 2: Green-screen cutout boxes (e.g., #00ef00 broadcast template frames)
  const greenBoxes = findConnectedComponents(greenMask, sampleW, sampleH, minPipPixels);
  const primaryGreen = greenBoxes.find((b) => b.area >= minMainPixels && b.area <= totalPixels * 0.92);
  if (primaryGreen) {
    const mainMedia = toPercentBox(primaryGreen, sampleW, sampleH);
    const secondGreen = greenBoxes.find((b) => b !== primaryGreen && b.area >= minPipPixels);
    const pipMedia = secondGreen ? toPercentBox(secondGreen, sampleW, sampleH) : null;
    const bars = deriveTextBarsFromStage(mainMedia);
    return {
      width: natW,
      height: natH,
      dataUrl,
      zones: {
        detectionMethod: 'auto-green',
        verified: false,
        chromaGreenCutout: true,
        mainMedia,
        pipMedia,
        ...bars,
      },
    };
  }

  // Pass 3: Dark black video box cutout
  const darkBoxes = findConnectedComponents(darkMask, sampleW, sampleH, Math.round(totalPixels * 0.12));
  const primaryDark = darkBoxes.find((b) => b.area <= totalPixels * 0.85);
  if (primaryDark) {
    const mainMedia = toPercentBox(primaryDark, sampleW, sampleH);
    const bars = deriveTextBarsFromStage(mainMedia);
    return {
      width: natW,
      height: natH,
      dataUrl,
      zones: {
        detectionMethod: 'auto-dark',
        verified: false,
        chromaGreenCutout: false,
        mainMedia,
        pipMedia: null,
        ...bars,
      },
    };
  }

  // Pass 4: Fallback standard broadcast stage
  const bars = deriveTextBarsFromStage(fallbackMain);
  return {
    width: natW,
    height: natH,
    dataUrl,
    zones: {
      detectionMethod: 'auto-fallback',
      verified: false,
      chromaGreenCutout: false,
      mainMedia: fallbackMain,
      pipMedia: null,
      ...bars,
    },
  };
}

export function buildChromaCutoutFrameCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || 1280;
  const h = img.naturalHeight || 720;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const diff = g - (r > b ? r : b);
    if (g >= 130 && diff >= 36) {
      if (diff >= 58) {
        data[i + 3] = 0;
      } else {
        const factor = (58 - diff) / 22;
        data[i + 3] = (data[i + 3] * factor) | 0;
        data[i + 1] = (r > b ? r : b);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}
