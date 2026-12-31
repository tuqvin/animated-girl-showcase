import { useCallback, useEffect, useState } from "react";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 25;

export function validatePhoto(file: File): string | null {
  if (!TYPES.includes(file.type)) return "Please choose a JPG, PNG or WEBP photograph.";
  if (file.size > MAX_MB * 1024 * 1024) return `That photograph is over ${MAX_MB} MB. Please choose a smaller one.`;
  return null;
}

/** Reads a photo inside the browser. It never leaves the device. */
export function useImageUpload() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const url = image?.src;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [image]);

  const choose = useCallback(async (file: File | undefined) => {
    if (!file) return;
    const problem = validatePhoto(file);
    if (problem) return setError(problem);
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    try {
      await img.decode();
      if (Math.min(img.naturalWidth, img.naturalHeight) < 200)
        throw new Error("That photograph is very small. Please choose one at least 200 pixels wide.");
      setError(null);
      setImage(img);
    } catch (e) {
      URL.revokeObjectURL(url);
      setError(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : "That photograph could not be opened. Please try another one.",
      );
    }
  }, []);

  const remove = useCallback(() => {
    setImage(null);
    setError(null);
  }, []);

  return { image, error, choose, remove };
}
