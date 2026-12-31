import { LANGUAGES, fontFor } from "@/data/languages";
import { ART_H, ART_W } from "./imageProcessing";

/** Row height, in em. Tight leading, so the letters knit into a surface. */
export const ROW_EM = 0.92;
/** Space kept around each phrase in the atlas so its glow is not clipped. */
export const PAD_EM = 0.3;

export interface PhraseMetric {
  /** Advance width in em, before the gap to the next phrase. */
  width: number;
  scale: number;
  /** Baseline measured from the top of the row, in em. */
  baseline: number;
}

export interface PlacedWord {
  lang: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function loadPhraseFonts(): Promise<void> {
  const timeout = new Promise<void>((r) => setTimeout(r, 6000));
  await Promise.race([
    Promise.allSettled(LANGUAGES.map((l) => document.fonts.load(fontFor(l, 40), l.phrase))),
    timeout,
  ]);
}

export function measurePhrases(): PhraseMetric[] {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw text.");
  return LANGUAGES.map((lang) => {
    ctx.font = fontFor(lang, 100);
    const m = ctx.measureText(lang.phrase);
    if (!lang.font) return { width: m.width / 100, scale: 1, baseline: 0.72 };
    const up = m.actualBoundingBoxAscent / 100;
    const down = m.actualBoundingBoxDescent / 100;
    const scale = Math.min(1.05, 0.96 / Math.max(0.1, up + down));
    return {
      width: (m.width / 100) * scale,
      scale,
      baseline: ROW_EM / 2 + ((up - down) / 2) * scale,
    };
  });
}

export interface LayoutInput {
  widths: readonly number[];
  detail: (x: number, y: number, w: number, h: number) => number;
  /** 0 = airy, 1 = very dense. */
  density: number;
  seed?: number;
}

/**
 * Sets rows of phrases across the artwork. Where the photo carries detail, a phrase's
 * space is divided into two rows of smaller phrases, up to twice.
 */
export function layoutWords({ widths, detail, density, seed = 60 }: LayoutInput): PlacedWord[] {
  const random = seededRandom(seed);
  const words: PlacedWord[] = [];
  const recent: number[] = [];
  const base = 17 - density * 6;
  const thresholds = [0.12, 0.3];
  const GAP = 0.24;

  const pick = (maxEm: number): number => {
    let best = -1;
    for (let i = 0; i < 24; i++) {
      const l = Math.floor(random() * widths.length);
      if ((widths[l] ?? 99) + GAP > maxEm) continue;
      best = l;
      if (!recent.includes(l)) break;
    }
    if (best >= 0) {
      recent.push(best);
      if (recent.length > 14) recent.shift();
    }
    return best;
  };

  const row = (x0: number, x1: number, y: number, h: number, level: number) => {
    const em = h / ROW_EM;
    const line: { lang: number; w: number }[] = [];
    let used = 0;
    for (;;) {
      const lang = pick(((x1 - x0) * 1.12 - used) / em);
      if (lang < 0) break;
      const w = ((widths[lang] ?? 1) + GAP) * em;
      line.push({ lang, w });
      used += w;
      if (used >= (x1 - x0) * 0.92) break;
    }
    if (!line.length) {
      const lang = widths.indexOf(Math.min(...widths));
      line.push({ lang, w: ((widths[lang] ?? 1) + GAP) * em });
      used = line[0]?.w ?? 1;
    }
    const stretch = (x1 - x0) / used;
    let x = x0;
    for (const item of line) {
      const w = item.w * stretch;
      const limit = thresholds[level];
      if (limit !== undefined && detail(x, y, w, h) > limit) {
        row(x, x + w, y, h / 2, level + 1);
        row(x, x + w, y + h / 2, h / 2, level + 1);
      } else {
        words.push({ lang: item.lang, x, y, w: w * (1 - GAP / ((widths[item.lang] ?? 1) + GAP)), h });
      }
      x += w;
    }
  };

  for (let y = -base * 0.4; y < ART_H; y += base) row(-random() * 70, ART_W + random() * 70, y, base, 0);
  return words;
}

export interface Atlas {
  canvas: HTMLCanvasElement;
  metrics: PhraseMetric[];
  /** u0, v0, u1, v1 for each phrase, padding included. */
  uv: [number, number, number, number][];
}

let atlasPromise: Promise<Atlas> | null = null;

/** Every phrase drawn once with Canvas text, shared by all portraits. */
export function getAtlas(): Promise<Atlas> {
  atlasPromise ??= (async () => {
    await loadPhraseFonts();
    const metrics = measurePhrases();
    const em = 100;
    const W = 2048;
    const cellH = Math.ceil((ROW_EM + 2 * PAD_EM) * em);
    const spots: { x: number; y: number; w: number }[] = [];
    let x = 0;
    let y = 0;
    for (const m of metrics) {
      const w = Math.ceil((m.width + 2 * PAD_EM) * em);
      if (x + w > W) {
        x = 0;
        y += cellH;
      }
      spots.push({ x, y, w });
      x += w;
    }
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = y + cellH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot draw text.");
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    LANGUAGES.forEach((lang, i) => {
      const s = spots[i];
      const m = metrics[i];
      if (!s || !m) return;
      ctx.direction = lang.rtl ? "rtl" : "ltr";
      ctx.font = fontFor(lang, em * m.scale);
      ctx.fillText(lang.phrase, s.x + PAD_EM * em, s.y + (PAD_EM + m.baseline) * em);
    });
    return {
      canvas,
      metrics,
      uv: spots.map((s) => [s.x / W, s.y / canvas.height, (s.x + s.w) / W, (s.y + cellH) / canvas.height]),
    };
  })();
  atlasPromise.catch(() => (atlasPromise = null));
  return atlasPromise;
}
