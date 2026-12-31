import { AnimatePresence, motion as m } from "framer-motion";
import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { useImageUpload } from "@/hooks/useImageUpload";
import { PhotoCropper, type CropperHandle } from "./PhotoCropper";

interface Props {
  upload: ReturnType<typeof useImageUpload>;
  onTransform: (photo: HTMLCanvasElement) => void;
}

export function UploadScreen({ upload, onTransform }: Props) {
  const { image, error, choose, remove } = upload;
  const input = useRef<HTMLInputElement>(null);
  const cropper = useRef<CropperHandle>(null);
  const [over, setOver] = useState(false);

  return (
    <section
      className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 pb-10 pt-24"
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void choose(e.dataTransfer.files[0]);
      }}
    >
      <h1 className="text-balance text-center font-display text-4xl leading-tight sm:text-5xl">
        Let’s create something beautiful.
      </h1>
      <p className="mt-2 text-balance text-center text-accent-foreground">
        {image
          ? "Place the face inside the oval, eyes just above its middle."
          : "Choose a photograph to transform into a portrait made of words."}
      </p>
      <input
        ref={input}
        type="file"
        aria-label="Choose a photograph"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="mt-6">
        <AnimatePresence mode="wait">
          {image ? (
            <m.div key={image.src} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <PhotoCropper ref={cropper} image={image} />
              <Button
                variant="gold"
                size="xl"
                className="mt-5 w-full"
                onClick={() => cropper.current && onTransform(cropper.current.crop())}
              >
                Transform My Photo
              </Button>
              <div className="mt-2 flex justify-center gap-2">
                <Button variant="ghost" onClick={() => input.current?.click()}>Replace photo</Button>
                <Button variant="ghost" onClick={remove}>Remove photo</Button>
              </div>
            </m.div>
          ) : (
            <m.button
              key="empty"
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => input.current?.click()}
              className={`upload-frame flex aspect-[5/4] w-full flex-col items-center justify-center gap-3 rounded-2xl px-6 ${over ? "is-over" : ""}`}
            >
              <ImagePlus className="size-9 text-primary" strokeWidth={1.2} />
              <span className="font-display text-2xl">Choose a photograph</span>
              <span className="text-sm text-muted-foreground">or drop one here. JPG, PNG or WEBP</span>
            </m.button>
          )}
        </AnimatePresence>
      </div>
      {error && <p role="alert" className="mt-4 text-center text-destructive">{error}</p>}
      {!image && (
        <p className="mx-auto mt-6 max-w-md text-balance text-center text-sm text-muted-foreground">
          One face, close up, in soft clear light works best. Your photograph stays on this device and is never uploaded.
        </p>
      )}
    </section>
  );
}
