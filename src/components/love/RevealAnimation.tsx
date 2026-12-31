import { AnimatePresence, motion as m } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Portrait } from "@/utils/portrait";
import { CodePanel } from "./CodePanel";
import { PortraitCanvas, type FilmTick } from "./PortraitCanvas";

interface Props {
  portrait: Portrait | null;
  name: string;
  motion: boolean;
  nextLabel: string;
  onNext: () => void;
}

export function RevealAnimation({ portrait, name, motion, nextLabel, onNext }: Props) {
  const [tick, setTick] = useState<FilmTick | null>(null);
  const [done, setDone] = useState(false);
  const [take, setTake] = useState(0);
  const finish = useCallback(() => setDone(true), []);
  const t = tick?.time ?? 0;
  const caption =
    t < 1.7
      ? "it began with three words"
      : t < 5
        ? "one love, every language"
        : t < (tick?.touchAt ?? 8) + 0.6
          ? "until it became you"
          : tick && t > tick.endAt
            ? name || "endlessly, you"
            : "";

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 pb-6 pt-16">
      <div className="film-stage relative">
        <PortraitCanvas
          key={take}
          portrait={portrait}
          mode="film"
          motion={motion}
          label={name ? `Portrait of ${name} made of words` : "Portrait made of words"}
          onTick={setTick}
          onDone={finish}
        />
        <div className="pointer-events-none absolute inset-x-0 top-4 text-center">
          <AnimatePresence mode="wait">
            {caption && (
              <m.p
                key={caption}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="caption-shadow font-display text-3xl italic text-foreground sm:text-4xl"
              >
                {caption}
              </m.p>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="w-full max-w-md">
        <CodePanel tick={tick} name={name} />
        <div className="mt-4 flex items-center justify-center gap-3">
          {done && (
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                setDone(false);
                setTick(null);
                setTake((n) => n + 1);
              }}
            >
              <RotateCcw /> Replay
            </Button>
          )}
          <Button variant={done ? "gold" : "ghost"} size="lg" onClick={onNext}>
            {done ? nextLabel : "Skip"}
          </Button>
        </div>
      </div>
    </div>
  );
}
