/**
 * General-purpose receipt & utility bill image preprocessor (pure HTML5 Canvas).
 * - 'raw': clean high-resolution resize preserving natural shading & colors (Pass 1, PSM.AUTO).
 * - 'standard': pure max(R,G,B) colored-box/watermark suppression + 2nd–98th percentile
 *   contrast stretch (Pass 2, PSM.AUTO — fades yellow/green/blue/red boxes & watermarks).
 * - 'high_contrast': max(R,G,B) + integral-image local mean adaptive thresholding at
 *   up to 2600px (Pass 3, PSM.SPARSE_TEXT — rescues creases, folds & faint thermal ink).
 */

function loadImage(source: File | string): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let objectUrl: string | null = null;
    const cleanup = () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
    };
    img.onload = () => resolve({ img, cleanup });
    img.onerror = () => {
      cleanup();
      reject(new Error('Failed to load receipt image'));
    };
    if (typeof source === 'string') {
      img.src = source;
    } else {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    }
  });
}

function applyAdaptiveThreshold(gray: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const stride = w + 1;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y += 1) {
    let rowSum = 0;
    const gRow = (y - 1) * w;
    const iRow = y * stride;
    const prevRow = (y - 1) * stride;
    for (let x = 1; x <= w; x += 1) {
      rowSum += gray[gRow + x - 1];
      integral[iRow + x] = integral[prevRow + x] + rowSum;
    }
  }

  const out = new Uint8ClampedArray(gray.length);
  const radius = 22;
  const offset = 14;
  for (let y = 0; y < h; y += 1) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x += 1) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      const count = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0];
      const mean = sum / count;
      out[y * w + x] = gray[y * w + x] < mean - offset ? 0 : 255;
    }
  }
  return out;
}

export async function preprocessReceiptImage(
  source: File | string,
  mode: 'raw' | 'standard' | 'high_contrast' = 'standard'
): Promise<string> {
  const { img, cleanup } = await loadImage(source);
  try {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error('Invalid image dimensions');
    }

    const maxSide = Math.max(srcW, srcH);
    let scale = 1;
    if (mode === 'high_contrast') {
      if (maxSide < 1600) {
        scale = Math.min(2.0, 2200 / maxSide);
      } else if (maxSide > 2600) {
        scale = 2400 / maxSide;
      }
    } else {
      if (maxSide < 1500) {
        scale = Math.min(2.0, 1800 / maxSide);
      } else if (maxSide > 2400) {
        scale = 2200 / maxSide;
      }
    }

    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    if (mode === 'raw') {
      return canvas.toDataURL('image/png');
    }

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const n = w * h;
    const gray = new Uint8ClampedArray(n);
    const hist = new Uint32Array(256);

    // Pure max(R, G, B): fades colored boxes & watermarks (cyan/blue, yellow, green, red)
    // while keeping dark black printed ink solidly dark.
    for (let i = 0, p = 0; i < n; i += 1, p += 4) {
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const maxC = r >= g && r >= b ? r : g >= b ? g : b;
      gray[i] = maxC;
      hist[maxC] += 1;
    }

    let processed: Uint8ClampedArray;
    if (mode === 'high_contrast') {
      processed = applyAdaptiveThreshold(gray, w, h);
    } else {
      // Gentle 2nd–98th percentile contrast stretch (no harsh sharpening that breaks thin thermal ink)
      const lowTarget = Math.floor(n * 0.02);
      const highTarget = Math.floor(n * 0.98);
      let acc = 0;
      let pLow = 0;
      let pHigh = 255;
      for (let bin = 0; bin < 256; bin += 1) {
        acc += hist[bin];
        if (acc >= lowTarget) {
          pLow = bin;
          break;
        }
      }
      acc = 0;
      for (let bin = 255; bin >= 0; bin -= 1) {
        acc += hist[bin];
        if (n - acc <= highTarget) {
          pHigh = bin;
          break;
        }
      }
      const span = Math.max(20, pHigh - pLow);
      processed = new Uint8ClampedArray(n);
      for (let i = 0; i < n; i += 1) {
        const s = ((gray[i] - pLow) * 255) / span;
        processed[i] = s < 0 ? 0 : s > 255 ? 255 : Math.round(s);
      }
    }

    for (let i = 0, p = 0; i < n; i += 1, p += 4) {
      const val = processed[i];
      data[p] = val;
      data[p + 1] = val;
      data[p + 2] = val;
      data[p + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    cleanup();
  }
}
