import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/data/languages";
import { drawArtwork } from "@/utils/canvasExport";
import { buildFilm, filmFrame, FULL } from "@/utils/filmTimeline";
import { ART_W } from "@/utils/imageProcessing";
import { wordAt, type Portrait } from "@/utils/portrait";
import { PortraitStage } from "@/utils/portraitStage";

export interface FilmTick {
  time: number;
  count: number;
  touchAt: number;
  endAt: number;
}

interface Props {
  portrait: Portrait | null;
  /** "film" plays the reveal; "still" shows the finished portrait and answers touch. */
  mode: "film" | "still";
  motion: boolean;
  loop?: boolean;
  label: string;
  onTick?: (t: FilmTick) => void;
  onDone?: () => void;
}

interface Tag {
  x: number;
  y: number;
  lang: number;
}

export function PortraitCanvas({ portrait, mode, motion, loop = false, label, onTick, onDone }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const tagEl = useRef<HTMLDivElement>(null);
  const [tagLang, setTagLang] = useState<number | null>(null);
  const callbacks = useRef({ onTick, onDone });
  callbacks.current = { onTick, onDone };

  useEffect(() => {
    const el = host.current;
    if (!el || !portrait) return;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 size-full";
    el.prepend(canvas);
    let stage: PortraitStage | null = null;
    try {
      stage = new PortraitStage(canvas);
      stage.setPortrait(portrait);
    } catch (e) {
      console.warn("Showing the still portrait instead of the film.", e);
      stage?.dispose();
      stage = null;
    }

    const film = buildFilm(portrait);
    const playing = mode === "film" && motion && stage !== null;
    let shownLang: number | null = null;
    const showTag = (tag: Tag | null) => {
      const lang = tag?.lang ?? null;
      if (lang !== shownLang) {
        shownLang = lang;
        setTagLang(lang);
      }
      if (tag && tagEl.current) {
        const x = Math.min(el.clientWidth - 70, Math.max(70, tag.x));
        tagEl.current.style.transform = `translate(${x}px, ${Math.max(70, tag.y)}px)`;
      }
    };

    if (!stage) {
      // No WebGL (or it failed): the same words, drawn once with Canvas text.
      const still = document.createElement("canvas");
      still.className = canvas.className;
      canvas.replaceWith(still);
      drawArtwork(still, portrait, 1400);
      const id = setTimeout(() => callbacks.current.onDone?.(), 1500);
      return () => {
        clearTimeout(id);
        still.remove();
      };
    }

    const s = stage;
    let raf = 0;
    let visible = true;
    let time = playing ? 0 : film.duration;
    let before = 0;
    let lastTick = -1;
    let done = false;
    let k = 0;
    const pointer = { x: ART_W / 2, y: 0, on: false };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) {
        before = 0;
        return;
      }
      const dt = before ? Math.min(0.1, (now - before) / 1000) : 0;
      before = now;
      const { clientWidth: cw, clientHeight: ch } = el;
      s.resize(cw, ch);

      if (playing && !done) {
        time += dt;
        if (time >= film.duration) {
          if (loop) time = 0;
          else {
            time = film.duration;
            done = true;
            callbacks.current.onDone?.();
          }
        }
        const f = filmFrame(film, time);
        s.render(f);
        const visit = film.visits.find((v) => time > v.from && time < v.to);
        showTag(
          visit
            ? {
                lang: visit.lang,
                x: ((visit.x - f.camera.x) / f.camera.w + 0.5) * cw,
                y: ((visit.y - f.camera.y) / f.camera.w) * cw + ch / 2,
              }
            : null,
        );
        if (Math.abs(time - lastTick) > 0.05) {
          lastTick = time;
          callbacks.current.onTick?.({
            time,
            count: s.countAt(f.spread * 1.1),
            touchAt: film.touchAt,
            endAt: film.endAt,
          });
        }
        return;
      }

      k += ((pointer.on ? 1 : 0) - k) * Math.min(1, dt * 7);
      const breath = motion && mode === "still" ? Math.sin(now / 3200) * 0.008 : 0;
      s.render({
        camera: { ...FULL, w: ART_W * (0.985 + breath) },
        spread: 1,
        morph: 1,
        touch: { x: pointer.x, y: pointer.y, k },
      });
    };
    raf = requestAnimationFrame(frame);
    if (mode === "film" && !playing) {
      callbacks.current.onTick?.({
        time: film.duration,
        count: portrait.words.length,
        touchAt: film.touchAt,
        endAt: film.endAt,
      });
      callbacks.current.onDone?.();
    }

    const watcher = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
    watcher.observe(el);

    const move = (e: PointerEvent) => {
      if (playing) return;
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      pointer.x = (px / r.width - 0.5) * ART_W + FULL.x;
      pointer.y = ((py - r.height / 2) / r.width) * ART_W + FULL.y;
      pointer.on = true;
      const word = wordAt(portrait, pointer.x, pointer.y);
      if (word) showTag({ lang: word.lang, x: px, y: py });
    };
    const leave = () => {
      pointer.on = false;
      if (!playing) showTag(null);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      setTagLang(null);
      s.dispose();
      canvas.remove();
    };
  }, [portrait, mode, motion, loop]);

  const lang = tagLang === null ? undefined : LANGUAGES[tagLang];
  return (
    <div ref={host} role="img" aria-label={label} className="relative size-full touch-pan-y overflow-hidden">
      <div ref={tagEl} aria-hidden className="pointer-events-none absolute left-0 top-0">
        {lang && (
          <>
            <span className="absolute -left-3 -top-3 size-6 rounded-full border border-foreground/80" />
            <span className="absolute bottom-6 left-0 flex -translate-x-1/2 animate-in flex-col items-center whitespace-nowrap rounded-full border border-foreground/25 bg-background/85 px-4 py-1 fade-in">
              <span className="font-display text-lg italic leading-tight text-foreground">{lang.name}</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
