import { LANGUAGES, fontFor } from "@/data/languages";
import { ART_H, ART_W } from "./imageProcessing";
import type { Portrait } from "./portrait";
import { ROW_EM, seededRandom } from "./typographyEngine";

function toCanvas(px: Uint8ClampedArray<ArrayBuffer>, w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")?.putImageData(new ImageData(px, w, h), 0, 0);
  return c;
}

/** Writes the portrait with Canvas text. Nothing but letters carries the image. */
export function drawArtwork(canvas: HTMLCanvasElement, p: Portrait, width: number, footer = 0) {
  const k = width / ART_W;
  const artH = Math.round(ART_H * k);
  canvas.width = width;
  canvas.height = artH + footer;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw the artwork.");

  // 1. Every phrase, as a stencil of letters.
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.textAlign = "left";
  const sorted = [...p.words].sort((a, b) => a.lang - b.lang || a.h - b.h);
  let key = "";
  for (const w of sorted) {
    const lang = LANGUAGES[w.lang];
    const m = p.atlas.metrics[w.lang];
    if (!lang || !m) continue;
    const em = (w.h / ROW_EM) * k;
    const next = `${w.lang}:${w.h}`;
    if (next !== key) {
      key = next;
      ctx.font = fontFor(lang, em * m.scale);
      ctx.direction = lang.rtl ? "rtl" : "ltr";
      ctx.lineWidth = em * 0.035;
    }
    ctx.setTransform((w.w * k) / (m.width * em), 0, 0, 1, w.x * k, w.y * k + m.baseline * em);
    ctx.fillText(lang.phrase, 0, 0);
    ctx.strokeText(lang.phrase, 0, 0);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // 2. Ink the letters according to the photo's tones.
  ctx.globalCompositeOperation = "source-in";
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(toCanvas(p.ink.mono, p.ink.width, p.ink.height), 0, 0, width, artH);

  // 3. A soft halo made from the inked letters themselves.
  const halo = document.createElement("canvas");
  halo.width = 400;
  halo.height = 500;
  const hctx = halo.getContext("2d");
  if (hctx) {
    hctx.imageSmoothingQuality = "high";
    hctx.drawImage(canvas, 0, 0, width, artH, 0, 0, 400, 500);
    ctx.globalCompositeOperation = "destination-over";
    ctx.globalAlpha = 0.6;
    ctx.drawImage(halo, 0, 0, width, artH);
    ctx.globalAlpha = 1;
  }

  // 4. Paper beneath, with a little grain.
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = `rgb(${p.background.join(",")})`;
  ctx.fillRect(0, 0, width, artH + footer);
  ctx.globalCompositeOperation = "source-over";
  const grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const gctx = grain.getContext("2d");
  if (gctx) {
    const img = gctx.createImageData(256, 256);
    const random = seededRandom(3);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = random() > 0.5 ? 255 : 0;
      img.data[i + 3] = random() * 13;
    }
    gctx.putImageData(img, 0, 0);
    const pattern = ctx.createPattern(grain, "repeat");
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, artH + footer);
    }
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

/** 3200 pixels wide: the largest that iPhones reliably allow. */
export async function exportArtwork(p: Portrait, name: string, message: string): Promise<Blob> {
  const width = 3200;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw the artwork.");
  const nameFont = `italic 500 170px "Cormorant Garamond", Georgia, serif`;
  const textFont = `italic 400 92px "Cormorant Garamond", Georgia, serif`;
  await Promise.allSettled([document.fonts.load(nameFont, name), document.fonts.load(textFont, message)]);
  ctx.font = textFont;
  const lines = message ? wrap(ctx, message, width * 0.74) : [];
  const footer = name || lines.length ? 170 + (name ? 210 : 0) + lines.length * 118 : 0;
  drawArtwork(canvas, p, width, footer);
  if (footer) {
    let y = (width * ART_H) / ART_W + 60;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.direction = "inherit";
    ctx.fillStyle = p.light ? "#2B1B16" : "#F4E9D8";
    if (name) {
      ctx.font = nameFont;
      ctx.fillText(name, width / 2, y, width * 0.85);
      y += 220;
    }
    ctx.font = textFont;
    ctx.globalAlpha = 0.8;
    for (const l of lines) {
      ctx.fillText(l, width / 2, y);
      y += 118;
    }
  }
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("The picture could not be saved.");
  return blob;
}
