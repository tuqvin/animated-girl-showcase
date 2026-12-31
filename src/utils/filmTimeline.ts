import { ART_H, ART_W } from "./imageProcessing";
import { wordAt, type Portrait } from "./portrait";

export interface Camera {
  x: number;
  y: number;
  /** Artwork units visible across the stage. */
  w: number;
}

export interface FilmFrame {
  camera: Camera;
  /** 0–1: how far the words have spread from the first one. */
  spread: number;
  /** 0–1: golden words turning into the portrait. */
  morph: number;
  touch: { x: number; y: number; k: number };
}

interface Key extends Camera {
  t: number;
}

export interface Film {
  duration: number;
  /** When the camera begins visiting the details. */
  touchAt: number;
  endAt: number;
  keys: Key[];
  visits: { from: number; to: number; x: number; y: number; lang: number }[];
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export const FULL: Camera = { x: ART_W / 2, y: ART_H / 2, w: ART_W };

export function buildFilm(p: Portrait): Film {
  const sx = p.start.x + p.start.w / 2;
  const sy = p.start.y + p.start.h / 2;
  const keys: Key[] = [
    { t: 0, x: sx, y: sy, w: p.start.w * 1.55 },
    { t: 1.1, x: sx, y: sy, w: p.start.w * 1.8 },
    { t: 2.5, x: sx, y: sy, w: p.start.w * 5 },
    { t: 5, ...FULL, w: ART_W * 1.02 },
    { t: 8, x: ART_W / 2, y: ART_H * 0.47, w: ART_W * 0.92 },
  ];
  const visits: Film["visits"] = [];
  let t = 8;
  for (const f of p.focus) {
    const x = f.x * ART_W;
    const y = f.y * ART_H;
    const w = f.zoom * ART_W;
    keys.push({ t: t + 0.85, x, y, w: w * 1.06 }, { t: t + 2, x, y, w: w * 0.94 });
    visits.push({ from: t + 0.75, to: t + 2.05, x, y, lang: wordAt(p, x, y)?.lang ?? nearest(p, x, y) });
    t += 2;
  }
  keys.push({ t: t + 1.6, ...FULL }, { t: t + 4, ...FULL, w: ART_W * 0.97 });
  return { duration: t + 4, touchAt: 7.4, endAt: t + 1.2, keys, visits };
}

function nearest(p: Portrait, x: number, y: number): number {
  let lang = 0;
  let best = Infinity;
  for (const w of p.words) {
    const d = Math.hypot(w.x + w.w / 2 - x, w.y + w.h / 2 - y);
    if (d < best) {
      best = d;
      lang = w.lang;
    }
  }
  return lang;
}

export function cameraAt(keys: Key[], t: number): Camera {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) return FULL;
  if (t <= first.t) return first;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (!a || !b || t > b.t) continue;
    const e = i <= 2 ? (t - a.t) / (b.t - a.t) : ease((t - a.t) / (b.t - a.t));
    const w = a.w * (b.w / a.w) ** e;
    // On a real zoom, move in step with the scale so the subject holds its place.
    const k = Math.abs(Math.log(b.w / a.w)) > 0.5 ? (w - a.w) / (b.w - a.w) : e;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w };
  }
  return last;
}

export function filmFrame(film: Film, t: number): FilmFrame {
  let touch = { x: 0, y: 0, k: 0 };
  for (const v of film.visits) {
    const k = smooth(v.from - 0.5, v.from + 0.2, t) * (1 - smooth(v.to - 0.1, v.to + 0.4, t));
    if (k > touch.k) touch = { x: v.x, y: v.y, k };
  }
  return {
    camera: cameraAt(film.keys, t),
    spread: 0.02 + 0.98 * clamp01((t - 0.7) / 3) ** 0.9,
    morph: smooth(4.3, 6.4, t),
    touch,
  };
}

/** Birth moment of a word: words near the first one appear first. */
export function birthOf(distance: number, random: number): number {
  return distance < 0.01 ? 0 : 0.03 + (0.8 * Math.log(1 + distance / 14)) / Math.log(1 + 1200 / 14) + random * 0.12;
}
