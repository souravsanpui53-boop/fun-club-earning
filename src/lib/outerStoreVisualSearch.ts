export interface VisualSearchCandidate {
  id: string;
  name: string;
  category: string;
  image: string;
  images?: string[];
}

export interface VisualSearchResult {
  matchedIds: string[];
  previewDataUrl: string;
  confidence: 'high' | 'medium' | 'low' | 'none';
  reason?: string;
}

interface ImagePixelSignature {
  fullPixels: Uint8ClampedArray;
  stdDev: number;
  aspect: number;
}

interface CachedProductVisual {
  base64: string;
  mimeType: string;
  sig: ImagePixelSignature;
}

const catalogVisualCache = new Map<string, CachedProductVisual>();
const failedImageCache = new Set<string>();

function computeRgbStdDev(pixels: Uint8ClampedArray): number {
  const totalChannels = (pixels.length / 4) * 3;
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
  }
  const mean = sum / Math.max(1, totalChannels);
  let varSum = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const dr = pixels[i] - mean;
    const dg = pixels[i + 1] - mean;
    const db = pixels[i + 2] - mean;
    varSum += dr * dr + dg * dg + db * db;
  }
  return Math.sqrt(varSum / Math.max(1, totalChannels));
}

function extractRegionSignatureFromSource(
  source: HTMLImageElement | HTMLCanvasElement,
  srcW: number,
  srcH: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): ImagePixelSignature | null {
  try {
    const size = 16;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const sx = Math.max(0, Math.floor(srcW * rx));
    const sy = Math.max(0, Math.floor(srcH * ry));
    const sw = Math.max(1, Math.floor(srcW * rw));
    const sh = Math.max(1, Math.floor(srcH * rh));

    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, size, size);
    const fullPixels = ctx.getImageData(0, 0, size, size).data;
    return {
      fullPixels,
      stdDev: computeRgbStdDev(fullPixels),
      aspect: sw / Math.max(1, sh),
    };
  } catch {
    return null;
  }
}

function createWorkingCanvas(
  img: HTMLImageElement,
  maxSide: number,
  quality: number
): { canvas: HTMLCanvasElement; dataUrl: string; base64: string; mimeType: string } | null {
  try {
    const nw = img.naturalWidth || img.width || 1;
    const nh = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, maxSide / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * scale));
    const h = Math.max(1, Math.round(nh * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.drawImage(img, 0, 0, w, h);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1] || '';
    return { canvas, dataUrl, base64, mimeType: 'image/jpeg' };
  } catch {
    return null;
  }
}

/**
 * Detects the dominant embedded photo rectangle inside a phone/Facebook post screenshot
 * by skipping uniform UI header/footer rows and blank side margins.
 */
function detectEmbeddedPhotoBox(canvas: HTMLCanvasElement): [number, number, number, number] | null {
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const w = canvas.width;
    const h = canvas.height;
    if (w < 32 || h < 32) return null;

    const data = ctx.getImageData(0, 0, w, h).data;
    const rowStdDevs: number[] = new Array(h).fill(0);
    const stepX = Math.max(1, Math.floor(w / 48));

    for (let y = 0; y < h; y++) {
      let sum = 0;
      let count = 0;
      for (let x = 0; x < w; x += stepX) {
        const idx = (y * w + x) * 4;
        sum += (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        count++;
      }
      const mean = sum / Math.max(1, count);
      let variance = 0;
      for (let x = 0; x < w; x += stepX) {
        const idx = (y * w + x) * 4;
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        const diff = lum - mean;
        variance += diff * diff;
      }
      rowStdDevs[y] = Math.sqrt(variance / Math.max(1, count));
    }

    // Find the tallest contiguous vertical run of rich visual rows (stdDev > 14)
    let bestStart = 0;
    let bestEnd = h - 1;
    let bestLen = 0;
    let curStart = -1;

    for (let y = 0; y < h; y++) {
      if (rowStdDevs[y] > 14) {
        if (curStart === -1) curStart = y;
      } else {
        if (curStart !== -1) {
          const len = y - curStart;
          if (len > bestLen) {
            bestLen = len;
            bestStart = curStart;
            bestEnd = y - 1;
          }
          curStart = -1;
        }
      }
    }
    if (curStart !== -1) {
      const len = h - curStart;
      if (len > bestLen) {
        bestLen = len;
        bestStart = curStart;
        bestEnd = h - 1;
      }
    }

    if (bestLen < h * 0.16) return null;
    return [0, bestStart / h, 1, Math.max(0.16, (bestEnd - bestStart + 1) / h)];
  } catch {
    return null;
  }
}

function getCorsFriendlyUrl(src: string): string {
  if (!src.startsWith('http://') && !src.startsWith('https://')) {
    return src;
  }
  if (src.includes('images.unsplash.com') && src.includes('w=')) {
    return src.replace(/w=\d+/, 'w=160');
  }
  return src;
}

function loadImageElement(src: string, allowCrossOrigin: boolean, timeoutMs = 800): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);
    const img = new Image();
    if (allowCrossOrigin && (src.startsWith('http://') || src.startsWith('https://'))) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      window.clearTimeout(timer);
      finish(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };
    img.src = src;
  });
}

async function loadCatalogVisual(src: string): Promise<CachedProductVisual | null> {
  if (!src || failedImageCache.has(src)) return null;
  const cached = catalogVisualCache.get(src);
  if (cached) return cached;

  const isRemote = src.startsWith('http://') || src.startsWith('https://');
  const candidateSrc = isRemote ? getCorsFriendlyUrl(src) : src;

  let img = await loadImageElement(candidateSrc, isRemote, 700);
  let thumb = img ? createWorkingCanvas(img, 96, 0.65) : null;
  let sig = img ? extractRegionSignatureFromSource(img, img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1, 0, 0, 1, 1) : null;

  if ((!thumb || !sig) && src.startsWith('https://')) {
    const proxied = `/api/image-proxy?url=${encodeURIComponent(src)}`;
    img = await loadImageElement(proxied, false, 800);
    thumb = img ? createWorkingCanvas(img, 96, 0.65) : null;
    sig = img ? extractRegionSignatureFromSource(img, img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1, 0, 0, 1, 1) : null;
  }

  if (!thumb || !sig) {
    failedImageCache.add(src);
    return null;
  }

  const entry: CachedProductVisual = {
    base64: thumb.base64,
    mimeType: thumb.mimeType,
    sig,
  };
  catalogVisualCache.set(src, entry);
  return entry;
}

export function prewarmOuterStoreVisualCatalog(products: VisualSearchCandidate[]): void {
  products.forEach((p) => {
    const src = (Array.isArray(p.images) && p.images[0]) || p.image;
    if (src && !catalogVisualCache.has(src) && !failedImageCache.has(src)) {
      void loadCatalogVisual(src);
    }
  });
}

function compareSignatures(
  scanSig: ImagePixelSignature,
  prodSig: ImagePixelSignature
): { mae: number; pearsonR: number } {
  const a = scanSig.fullPixels;
  const b = prodSig.fullPixels;
  const n = (a.length / 4) * 3;
  let sumA = 0;
  let sumB = 0;
  let absDiff = 0;

  for (let i = 0; i < a.length; i += 4) {
    sumA += a[i] + a[i + 1] + a[i + 2];
    sumB += b[i] + b[i + 1] + b[i + 2];
    absDiff +=
      Math.abs(a[i] - b[i]) +
      Math.abs(a[i + 1] - b[i + 1]) +
      Math.abs(a[i + 2] - b[i + 2]);
  }

  const meanA = sumA / n;
  const meanB = sumB / n;
  let cov = 0;
  let varA = 0;
  let varB = 0;

  for (let i = 0; i < a.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const da = a[i + c] - meanA;
      const db = b[i + c] - meanB;
      cov += da * db;
      varA += da * da;
      varB += db * db;
    }
  }

  const denom = Math.sqrt(varA * varB);
  const pearsonR = denom > 0 ? cov / denom : 0;
  const mae = absDiff / n;
  return { mae, pearsonR };
}

function runInstantLocalVisualMatch(
  workingCanvas: HTMLCanvasElement,
  candidates: { id: string; sigs: ImagePixelSignature[] }[]
): string[] {
  const cw = workingCanvas.width;
  const ch = workingCanvas.height;

  const autoBox = detectEmbeddedPhotoBox(workingCanvas);

  const regions: [number, number, number, number][] = [
    [0, 0, 1, 1],
    [0.06, 0.06, 0.88, 0.88],
    [0.1, 0.1, 0.8, 0.8],
    // Multi-band crops targeting embedded Facebook post photos inside phone screenshots
    [0, 0.14, 1, 0.42],
    [0, 0.20, 1, 0.46],
    [0, 0.26, 1, 0.46],
    [0, 0.34, 1, 0.46],
    [0, 0.42, 1, 0.44],
    [0.03, 0.16, 0.94, 0.44],
    [0.03, 0.22, 0.94, 0.50],
    [0.03, 0.30, 0.94, 0.48],
    [0.03, 0.38, 0.94, 0.45],
    [0.06, 0.22, 0.88, 0.42],
    [0.06, 0.30, 0.88, 0.42],
  ];

  if (autoBox) {
    regions.unshift(autoBox);
    regions.unshift([
      Math.min(0.95, autoBox[0] + 0.03),
      Math.min(0.95, autoBox[1] + 0.02),
      Math.max(0.1, autoBox[2] - 0.06),
      Math.max(0.1, autoBox[3] - 0.04),
    ]);
  }

  const querySigs = regions
    .map(([rx, ry, rw, rh]) => extractRegionSignatureFromSource(workingCanvas, cw, ch, rx, ry, rw, rh))
    .filter((s): s is ImagePixelSignature => Boolean(s));

  const scored: { id: string; score: number }[] = [];

  for (const cand of candidates) {
    if (!cand.sigs.length) continue;
    let bestForCand = -Infinity;

    for (const prodSig of cand.sigs) {
      for (const qSig of querySigs) {
        const cmp = compareSignatures(qSig, prodSig);
        const isSolid = prodSig.stdDev < 14 || qSig.stdDev < 14;
        const matched = isSolid
          ? cmp.mae <= 10.5
          : cmp.pearsonR >= 0.865 && cmp.mae <= 26;

        if (matched) {
          const score = cmp.pearsonR * 100 - cmp.mae * 0.45;
          if (score > bestForCand) {
            bestForCand = score;
          }
        }
      }
    }

    if (bestForCand > -Infinity) {
      scored.push({ id: cand.id, score: bestForCand });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return Array.from(new Set(scored.map((s) => s.id))).slice(0, 3);
}

export async function matchOuterStoreProductByImage(
  file: File,
  products: VisualSearchCandidate[]
): Promise<VisualSearchResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const queryImg = await loadImageElement(objectUrl, false, 1500);
    if (!queryImg) {
      return {
        matchedIds: [],
        previewDataUrl: '',
        confidence: 'none',
      };
    }

    // Compress uploaded screenshot/photo immediately to <= 480px JPEG for instant processing
    const compressedQuery = createWorkingCanvas(queryImg, 480, 0.72);
    if (!compressedQuery) {
      return {
        matchedIds: [],
        previewDataUrl: '',
        confidence: 'none',
      };
    }

    // Load cached or quick-fetch thumbnails/signatures (caps remote wait cleanly)
    const resolvedCandidates = await Promise.all(
      products.map(async (p) => {
        const imgUrls = Array.from(
          new Set(
            [p.image, ...(Array.isArray(p.images) ? p.images : [])]
              .filter((u): u is string => typeof u === 'string' && u.length > 0)
              .slice(0, 2)
          )
        );
        const visuals = (await Promise.all(imgUrls.map((u) => loadCatalogVisual(u)))).filter(
          (v): v is CachedProductVisual => Boolean(v)
        );
        return {
          id: p.id,
          name: p.name,
          category: p.category,
          imageBase64: visuals[0]?.base64 || '',
          mimeType: visuals[0]?.mimeType || 'image/jpeg',
          sigs: visuals.map((v) => v.sig),
        };
      })
    );

    // Phase 1 (< 60ms): Instant Client-Side Auto-Crop + Multi-Region Visual Match
    const instantLocalIds = runInstantLocalVisualMatch(
      compressedQuery.canvas,
      resolvedCandidates.map((c) => ({ id: c.id, sigs: c.sigs }))
    );

    if (instantLocalIds.length > 0) {
      return {
        matchedIds: instantLocalIds,
        previewDataUrl: compressedQuery.dataUrl,
        confidence: 'high',
        reason: 'Screenshot er sathe OUTER Store er product photo mile geche',
      };
    }

    // Phase 2 (Hard 1.6s timeout): Fast Flash-Lite Vision Match for cropped/angled/social-media screenshots
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1600);
    try {
      const response = await fetch('/api/outer-store/visual-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          queryImageBase64: compressedQuery.base64,
          queryMimeType: compressedQuery.mimeType,
          candidates: resolvedCandidates.map(({ id, name, category, imageBase64, mimeType }) => ({
            id,
            name,
            category,
            imageBase64,
            mimeType,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const aiIds: string[] = Array.isArray(data?.matchedProductIds)
          ? data.matchedProductIds.map((x: unknown) => String(x))
          : [];

        const confRaw = String(data?.confidence || '').toLowerCase();
        const confidence: VisualSearchResult['confidence'] =
          confRaw === 'high' || confRaw === 'medium' || confRaw === 'low'
            ? confRaw
            : aiIds.length > 0
            ? 'medium'
            : 'none';

        return {
          matchedIds: aiIds,
          previewDataUrl: compressedQuery.dataUrl,
          confidence,
          reason: typeof data?.reason === 'string' ? data.reason : undefined,
        };
      }
    } catch {
      // Timeout or unavailable — fall through immediately with no match
    } finally {
      window.clearTimeout(timer);
    }

    return {
      matchedIds: [],
      previewDataUrl: compressedQuery.dataUrl,
      confidence: 'none',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
