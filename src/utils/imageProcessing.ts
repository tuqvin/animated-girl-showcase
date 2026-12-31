/** Portraits live in a fixed 1000 × 1250 coordinate space. */
export const ART_W = 1000;
export const ART_H = 1250;
const MAP_W = 640;
const MAP_H = 800;

export type PortraitStyle = "classic" | "cinematic" | "vintage" | "golden";
export type PortraitBackground = "chocolate" | "cream" | "sepia";
export type RGB = readonly [number, number, number];

export interface InkMaps {
  width: number;
  height: number;
  /** RGBA ink used at rest. Alpha is how much ink a letter receives at that point. */
  mono: Uint8ClampedArray<ArrayBuffer>;
  /** RGBA ink in the photo's own colours, shown where the portrait is touched. */
  color: Uint8ClampedArray<ArrayBuffer>;
  /** Average visual importance (0–1) of a rectangle in artwork coordinates. */
  detail: (x: number, y: number, w: number, h: number) => number;
}

export const BACKGROUNDS: Record<PortraitBackground, { rgb: RGB; light: boolean }> = {
  chocolate: { rgb: [27, 15, 11], light: false },
  cream: { rgb: [244, 233, 216], light: true },
  sepia: { rgb: [203, 173, 130], light: true },
};

const RAMPS: Record<PortraitStyle, { dark: [RGB, RGB, RGB]; ink: RGB; photo: number }> = {
  classic: { dark: [[128, 98, 78], [222, 198, 172], [255, 248, 236]], ink: [33, 19, 15], photo: 0 },
  cinematic: { dark: [[128, 92, 72], [226, 190, 160], [255, 244, 228]], ink: [48, 24, 18], photo: 0.6 },
  vintage: { dark: [[122, 78, 50], [206, 158, 108], [240, 214, 168]], ink: [92, 52, 28], photo: 0 },
  golden: { dark: [[134, 86, 36], [218, 164, 84], [255, 232, 168]], ink: [122, 76, 20], photo: 0 },
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function luminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Separable box blur, returns a new array. */
export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const pass = (a: Float32Array, len: number, lines: number, step: number, jump: number) => {
    const out = new Float32Array(a.length);
    for (let l = 0; l < lines; l++) {
      const o = l * jump;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[o + Math.min(len - 1, Math.max(0, i)) * step] ?? 0;
      for (let i = 0; i < len; i++) {
        out[o + i * step] = sum / (2 * r + 1);
        sum += a[o + Math.min(len - 1, i + r + 1) * step] ?? 0;
        sum -= a[o + Math.max(0, i - r) * step] ?? 0;
      }
    }
    return out;
  };
  return pass(pass(src, w, h, 1, w), h, w, w, 1);
}

/** Stretches the tones so the darkest and brightest few percent reach black and white. */
export function autoContrast(l: Float32Array): Float32Array {
  const hist = new Uint32Array(256);
  for (const v of l) {
    const i = Math.round(clamp01(v) * 255);
    hist[i] = (hist[i] ?? 0) + 1;
  }
  const at = (q: number) => {
    let n = 0;
    for (let i = 0; i < 256; i++) {
      n += hist[i] ?? 0;
      if (n >= q * l.length) return i / 255;
    }
    return 1;
  };
  const lo = at(0.03);
  const hi = Math.max(lo + 0.08, at(0.985));
  return l.map((v) => clamp01((v - lo) / (hi - lo)));
}

function ramp([a, b, c]: [RGB, RGB, RGB], t: number): [number, number, number] {
  const [p, q, k] = t < 0.5 ? [a, b, t * 2] : [b, c, t * 2 - 1];
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
}

export function analysePhoto(
  source: CanvasImageSource,
  opts: { style: PortraitStyle; background: PortraitBackground; scale: number },
): InkMaps {
  const w = MAP_W;
  const h = MAP_H;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot read the photo.");
  ctx.imageSmoothingQuality = "high";
  const dw = w * opts.scale;
  const dh = h * opts.scale;
  const ox = (w - dw) / 2;
  const oy = (h - dh) * 0.42;
  ctx.drawImage(source, ox, oy, dw, dh);
  const px = ctx.getImageData(0, 0, w, h).data;

  const raw = new Float32Array(w * h);
  for (let i = 0; i < raw.length; i++)
    raw[i] = luminance(px[i * 4] ?? 0, px[i * 4 + 1] ?? 0, px[i * 4 + 2] ?? 0);
  const tone = autoContrast(raw);
  const soft = boxBlur(tone, w, h, 14);

  // Visual importance: local edges, spread a little, weighted towards the face area.
  const edges = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      edges[i] = Math.hypot((tone[i + 1] ?? 0) - (tone[i - 1] ?? 0), (tone[i + w] ?? 0) - (tone[i - w] ?? 0));
    }
  const importance = boxBlur(edges, w, h, 6);

  const { light } = BACKGROUNDS[opts.background];
  const style = RAMPS[opts.style];
  const mono = new Uint8ClampedArray(w * h * 4);
  const color = new Uint8ClampedArray(w * h * 4);
  // Summed-area table for fast region averages.
  const sat = new Float64Array((w + 1) * (h + 1));

  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const nx = (x - ox) / dw;
      const ny = (y - oy) / dh;
      const edge = clamp01(Math.min(nx, 1 - nx) / 0.07) * clamp01(Math.min(ny + 0.03, 1 - ny) / 0.09);
      const oval = Math.hypot((nx - 0.5) / 0.68, (ny - 0.42) / 0.72);
      const keep = edge * (1 - clamp01((oval - 0.62) / 0.5) * 0.75);

      const face = Math.exp(-((nx - 0.5) ** 2 / 0.06 + (ny - 0.4) ** 2 / 0.06));
      row += clamp01((importance[i] ?? 0) * 9) * 0.75 * keep + face * 0.3;
      sat[(y + 1) * (w + 1) + x + 1] = (sat[y * (w + 1) + x + 1] ?? 0) + row;

      // Unsharp mask keeps lashes, lips and hair legible once they are made of letters.
      const t = clamp01((tone[i] ?? 0) + ((tone[i] ?? 0) - (soft[i] ?? 0)) * 0.55);
      const r = px[i * 4] ?? 0;
      const g = px[i * 4 + 1] ?? 0;
      const b = px[i * 4 + 2] ?? 0;
      const lum = Math.max(0.08, luminance(r, g, b));
      const j = i * 4;
      let alpha: number;
      let ink: [number, number, number];
      let hue: [number, number, number];
      const grey = lum * 255;
      if (light) {
        alpha = 0.05 + 0.95 * (1 - t) ** 1.15 * keep;
        ink = [style.ink[0], style.ink[1], style.ink[2]];
        const k = 0.62;
        hue = [(grey + (r - grey) * 1.8) * k, (grey + (g - grey) * 1.8) * k, (grey + (b - grey) * 1.8) * k];
      } else {
        alpha = 0.055 + 0.945 * t ** 1.35 * keep;
        ink = ramp(style.dark, t);
        const k = Math.min(2.6, 0.85 / lum);
        hue = [(grey + (r - grey) * 1.45) * k, (grey + (g - grey) * 1.45) * k, (grey + (b - grey) * 1.45) * k];
      }
      for (let c = 0; c < 3; c++) {
        const base = ink[c] ?? 0;
        const tint = hue[c] ?? 0;
        mono[j + c] = base + (tint - base) * style.photo;
        color[j + c] = tint;
      }
      mono[j + 3] = alpha * 255;
      color[j + 3] = Math.min(1, alpha * 1.15 + 0.04 * keep) * 255;
    }
  }

  const sx = w / ART_W;
  const sy = h / ART_H;
  const detail = (x: number, y: number, rw: number, rh: number) => {
    const x0 = Math.floor(clamp01(x / ART_W) * w);
    const y0 = Math.floor(clamp01(y / ART_H) * h);
    const x1 = Math.min(w, Math.max(x0 + 1, Math.ceil((x + rw) * sx)));
    const y1 = Math.min(h, Math.max(y0 + 1, Math.ceil((y + rh) * sy)));
    if (x1 <= x0 || y1 <= y0) return 0;
    const at = (cx: number, cy: number) => sat[cy * (w + 1) + cx] ?? 0;
    return (at(x1, y1) - at(x0, y1) - at(x1, y0) + at(x0, y0)) / ((x1 - x0) * (y1 - y0));
  };
  return { width: w, height: h, mono, color, detail };
}
