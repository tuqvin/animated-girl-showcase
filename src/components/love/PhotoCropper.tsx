import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

export interface CropperHandle {
  crop: () => HTMLCanvasElement;
}

const OUT_W = 960;
const OUT_H = 1200;

/** Drag, pinch or scroll to position the face inside the oval. */
export function PhotoCropper({ image, ref }: { image: HTMLImageElement; ref: Ref<CropperHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [turns, setTurns] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const sideways = turns % 2 === 1;
  const iw = sideways ? image.naturalHeight : image.naturalWidth;
  const ih = sideways ? image.naturalWidth : image.naturalHeight;
  const fit = Math.max(OUT_W / iw, OUT_H / ih) * zoom;
  const maxX = Math.max(0, (iw * fit - OUT_W) / 2);
  const maxY = Math.max(0, (ih * fit - OUT_H) / 2);
  const x = Math.min(maxX, Math.max(-maxX, offset.x));
  const y = Math.min(maxY, Math.max(-maxY, offset.y));

  const draw = useCallback(
    (target: HTMLCanvasElement) => {
      target.width = OUT_W;
      target.height = OUT_H;
      const ctx = target.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingQuality = "high";
      ctx.translate(OUT_W / 2 + x, OUT_H / 2 + y);
      ctx.rotate((turns * Math.PI) / 2);
      ctx.scale(fit, fit);
      ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    },
    [image, fit, turns, x, y],
  );

  useEffect(() => {
    if (canvas.current) draw(canvas.current);
  }, [draw]);

  useImperativeHandle(ref, () => ({
    crop: () => {
      const out = document.createElement("canvas");
      draw(out);
      return out;
    },
  }), [draw]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 16 : e.deltaY));
      setZoom((z) => Math.min(4, Math.max(1, z * Math.exp(-delta * 0.003))));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, next);
    if (other) {
      const ratio =
        Math.hypot(next.x - other.x, next.y - other.y) / Math.max(1, Math.hypot(prev.x - other.x, prev.y - other.y));
      setZoom((z) => Math.min(4, Math.max(1, z * ratio)));
      return;
    }
    const k = OUT_W / e.currentTarget.clientWidth;
    setOffset({ x: x + (next.x - prev.x) * k, y: y + (next.y - prev.y) * k });
  };
  const release = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);

  return (
    <div className="w-full">
      <div className="relative mx-auto aspect-[4/5] max-h-[52dvh] overflow-hidden rounded-xl">
        <canvas
          ref={canvas}
          aria-label="Your photograph. Drag to move it."
          className="size-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
        />
        <div className="crop-guide pointer-events-none absolute left-1/2 top-[43%] h-[62%] w-[56%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-foreground/70" />
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Slider aria-label="Zoom" min={1} max={4} step={0.01} value={[zoom]} onValueChange={([v]) => setZoom(v ?? 1)} />
        <Button
          variant="ghost"
          onClick={() => {
            setTurns((t) => (t + 1) % 4);
            setOffset({ x: 0, y: 0 });
          }}
        >
          <RotateCw /> Rotate
        </Button>
      </div>
    </div>
  );
}
