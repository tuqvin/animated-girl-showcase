import {
  analysePhoto,
  ART_H,
  ART_W,
  BACKGROUNDS,
  type InkMaps,
  type PortraitBackground,
  type PortraitStyle,
  type RGB,
} from "./imageProcessing";
import { getAtlas, layoutWords, type Atlas, type PlacedWord } from "./typographyEngine";

export interface PortraitOptions {
  style: PortraitStyle;
  background: PortraitBackground;
  density: number;
  scale: number;
}

/** A place the film's camera visits, in 0–1 photo coordinates. */
export interface FocusPoint {
  x: number;
  y: number;
  /** Camera width as a share of the artwork. */
  zoom: number;
}

export interface Portrait {
  atlas: Atlas;
  words: PlacedWord[];
  ink: InkMaps;
  background: RGB;
  light: boolean;
  /** The "I love you" the film opens on. */
  start: PlacedWord;
  focus: FocusPoint[];
}

export const DEFAULT_OPTIONS: PortraitOptions = {
  style: "classic",
  background: "chocolate",
  density: 0.6,
  scale: 1,
};

/** Matches the oval guide on the crop screen. */
export const GUIDE_FOCUS: FocusPoint[] = [
  { x: 0.4, y: 0.37, zoom: 0.27 },
  { x: 0.6, y: 0.37, zoom: 0.27 },
  { x: 0.5, y: 0.56, zoom: 0.32 },
];

export async function createPortrait(
  photo: CanvasImageSource,
  options: PortraitOptions,
  focus: FocusPoint[] = GUIDE_FOCUS,
): Promise<Portrait> {
  const atlas = await getAtlas();
  const ink = analysePhoto(photo, options);
  const words = layoutWords({
    widths: atlas.metrics.map((m) => m.width),
    detail: ink.detail,
    density: options.density,
  });
  let start = words[0];
  let best = Infinity;
  for (const w of words) {
    const d = Math.hypot(w.x + w.w / 2 - ART_W * 0.5, w.y - ART_H * 0.38);
    if (w.lang === 0 && d < best) {
      best = d;
      start = w;
    }
  }
  if (!start) throw new Error("The portrait could not be composed.");
  const theme = BACKGROUNDS[options.background];
  const s = options.scale;
  return {
    atlas,
    words,
    ink,
    background: theme.rgb,
    light: theme.light,
    start,
    focus: focus.map((f) => ({
      x: (1 - s) / 2 + f.x * s,
      y: (1 - s) * 0.42 + f.y * s,
      zoom: f.zoom * s,
    })),
  };
}

export function wordAt(p: Portrait, x: number, y: number): PlacedWord | undefined {
  return p.words.find((w) => x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h);
}
