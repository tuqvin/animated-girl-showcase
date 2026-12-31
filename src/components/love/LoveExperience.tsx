import { AnimatePresence, motion as m, MotionConfig } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import iffa from "@/assets/iffa_portrait.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { useImageUpload } from "@/hooks/useImageUpload";
import { useMotion } from "@/hooks/useMotion";
import { usePortraitGenerator } from "@/hooks/usePortraitGenerator";
import { DEFAULT_OPTIONS, type FocusPoint } from "@/utils/portrait";
import { ArtworkScreen } from "./ArtworkScreen";
import { IntroScreen } from "./IntroScreen";
import { PersonalizationScreen } from "./PersonalizationScreen";
import { RevealAnimation } from "./RevealAnimation";
import { UploadScreen } from "./UploadScreen";

const OPENING_NAME = "Iffa";
/** Her eyes, lips and earring in the opening photo. */
const OPENING_FOCUS: FocusPoint[] = [
  { x: 0.4, y: 0.297, zoom: 0.27 },
  { x: 0.636, y: 0.289, zoom: 0.27 },
  { x: 0.534, y: 0.494, zoom: 0.32 },
  { x: 0.268, y: 0.427, zoom: 0.24 },
];

type Screen = "intro" | "film" | "upload" | "personalize" | "reveal" | "artwork";
const NO_DEDICATION = { name: "", message: "" };

export function LoveExperience() {
  const [screen, setScreen] = useState<Screen>("intro");
  const { motion, toggleMotion } = useMotion();
  const upload = useImageUpload();
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [dedication, setDedication] = useState(NO_DEDICATION);
  const [openingPhoto, setOpeningPhoto] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = iffa.url;
    img.decode().then(() => setOpeningPhoto(img), (e: unknown) => console.error(e));
  }, []);
  useEffect(() => window.scrollTo(0, 0), [screen]);

  const opening = usePortraitGenerator(openingPhoto, DEFAULT_OPTIONS, OPENING_FOCUS);
  const mine = usePortraitGenerator(photo, options);

  const reset = (to: Screen) => {
    upload.remove();
    setPhoto(null);
    setOptions(DEFAULT_OPTIONS);
    setDedication(NO_DEDICATION);
    setScreen(to);
  };

  return (
    <MotionConfig reducedMotion={motion ? "never" : "always"}>
      <div className="atmosphere relative min-h-dvh overflow-x-clip">
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-3">
          <button type="button" onClick={() => reset("intro")} className="min-h-11 font-display text-lg italic text-foreground">
            Love in 60 Languages
          </button>
          <Button variant="ghost" onClick={toggleMotion}>
            {motion ? <Pause /> : <Play />}
            {motion ? "Pause motion" : "Play motion"}
          </Button>
        </header>
        <AnimatePresence mode="wait">
          <m.main
            key={screen}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          >
            {screen === "intro" && (
              <IntroScreen portrait={opening.portrait} name={OPENING_NAME} motion={motion} onCreate={() => setScreen("upload")} onWatch={() => setScreen("film")} />
            )}
            {screen === "film" && (
              <RevealAnimation portrait={opening.portrait} name={OPENING_NAME} motion={motion} nextLabel="Create Your Portrait" onNext={() => setScreen("upload")} />
            )}
            {screen === "upload" && (
              <UploadScreen
                upload={upload}
                onTransform={(c) => {
                  setPhoto(c);
                  setScreen("personalize");
                }}
              />
            )}
            {screen === "personalize" && (
              <PersonalizationScreen
                portrait={mine.portrait}
                error={mine.error}
                options={options}
                dedication={dedication}
                onOptions={setOptions}
                onDedication={setDedication}
                onReveal={() => setScreen("reveal")}
                onSkip={() => {
                  setOptions(DEFAULT_OPTIONS);
                  setDedication(NO_DEDICATION);
                  setScreen("reveal");
                }}
                onBack={() => setScreen("upload")}
              />
            )}
            {screen === "reveal" && (
              <RevealAnimation portrait={mine.portrait} name={dedication.name.trim()} motion={motion} nextLabel="See the Artwork" onNext={() => setScreen("artwork")} />
            )}
            {screen === "artwork" && mine.portrait && (
              <ArtworkScreen portrait={mine.portrait} dedication={dedication} motion={motion} onAnother={() => reset("upload")} onRestart={() => reset("intro")} />
            )}
          </m.main>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
