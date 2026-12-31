import { useEffect, useState } from "react";
import { createPortrait, type FocusPoint, type Portrait, type PortraitOptions } from "@/utils/portrait";

export function usePortraitGenerator(
  photo: HTMLCanvasElement | HTMLImageElement | null,
  options: PortraitOptions,
  focus?: FocusPoint[],
) {
  const [portrait, setPortrait] = useState<Portrait | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { style, background, density, scale } = options;

  useEffect(() => {
    if (!photo) {
      setPortrait(null);
      return;
    }
    let live = true;
    // Waiting a moment keeps the sliders smooth.
    const id = setTimeout(() => {
      createPortrait(photo, { style, background, density, scale }, focus)
        .then((p) => {
          if (!live) return;
          setPortrait(p);
          setError(null);
        })
        .catch((e: unknown) => {
          console.error(e);
          if (live) setError("The portrait could not be composed. Please try another photograph.");
        });
    }, 90);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [photo, style, background, density, scale, focus]);

  return { portrait, error };
}
