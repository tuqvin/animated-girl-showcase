import { motion as m } from "framer-motion";
import { Download, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { LANGUAGES } from "@/data/languages";
import { exportArtwork } from "@/utils/canvasExport";
import type { Portrait } from "@/utils/portrait";
import type { Dedication } from "./PersonalizationScreen";
import { PortraitCanvas } from "./PortraitCanvas";

interface Props {
  portrait: Portrait;
  dedication: Dedication;
  motion: boolean;
  onAnother: () => void;
  onRestart: () => void;
}

export function ArtworkScreen({ portrait, dedication, motion, onAnother, onRestart }: Props) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [index, setIndex] = useState(0);
  const name = dedication.name.trim();
  const message = dedication.message.trim();

  useEffect(() => {
    if (!motion) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % LANGUAGES.length), 2600);
    return () => clearInterval(id);
  }, [motion]);

  const download = async () => {
    setState("saving");
    // Let the button show its progress before the heavy drawing begins.
    await new Promise((r) => setTimeout(r, 60));
    try {
      const blob = await exportArtwork(portrait, name, message);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `love-in-60-languages${name ? `-${name.replace(/[^\p{L}\p{N}]+/gu, "-")}` : ""}.png`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setState("saved");
    } catch (e) {
      console.error(e);
      setState("failed");
    }
  };

  const lang = LANGUAGES[index];
  return (
    <section className="mx-auto grid min-h-dvh max-w-7xl items-center gap-8 px-5 pb-12 pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-12">
      <m.figure
        initial={{ opacity: 0, scale: 1.03 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="art-stage art-light mx-auto max-h-[84dvh] rounded-md"
      >
        <PortraitCanvas portrait={portrait} mode="still" motion={motion} label={name ? `Portrait of ${name} made of words` : "Your portrait made of words"} />
      </m.figure>
      <m.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.35 }}
        className="text-center lg:text-left"
      >
        {name && <p className="mb-2 break-words font-display text-3xl italic text-primary">{name}</p>}
        <h1 className="text-balance font-display text-4xl leading-[1.05] sm:text-6xl">
          One feeling. Sixty languages. Endless meaning.
        </h1>
        <p className="mt-4 text-pretty text-accent-foreground">
          {message || "Because some feelings deserve to be expressed in every language."}
        </p>
        {lang && (
          <div className="mt-6 h-16" aria-hidden>
            <m.div key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <p dir="auto" className="text-center text-xl text-foreground lg:text-left" style={{ fontFamily: `"${lang.font ?? "Cormorant Garamond"}", serif` }}>
                {lang.phrase}
              </p>
              <p className="text-sm text-muted-foreground">{lang.name}</p>
            </m.div>
          </div>
        )}
        <p className="text-sm text-muted-foreground">Touch the portrait to see which language you’re touching.</p>
        <div className="mt-6 flex flex-col items-center gap-2 lg:items-start">
          <Button variant="gold" size="xl" className="w-full max-w-sm" disabled={state === "saving"} onClick={() => void download()}>
            {state === "saving" ? <LoaderCircle className="animate-spin" /> : <Download />}
            {state === "saving" ? "Writing every word…" : "Download Artwork"}
          </Button>
          <p role="status" className="min-h-5 text-sm text-accent-foreground">
            {state === "saved" && "Your artwork is ready in your downloads."}
            {state === "failed" && "The picture could not be saved. Please try again."}
          </p>
          <div className="flex flex-wrap justify-center gap-1">
            <Button variant="ghost" onClick={onAnother}>Create Another Portrait</Button>
            <Button variant="ghost" onClick={onRestart}>Start Again</Button>
          </div>
        </div>
      </m.div>
    </section>
  );
}
