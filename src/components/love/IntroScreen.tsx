import { motion as m } from "framer-motion";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Portrait } from "@/utils/portrait";
import { PortraitCanvas } from "./PortraitCanvas";

interface Props {
  portrait: Portrait | null;
  name: string;
  motion: boolean;
  onCreate: () => void;
  onWatch: () => void;
}

export function IntroScreen({ portrait, name, motion, onCreate, onWatch }: Props) {
  return (
    <section className="mx-auto grid min-h-dvh max-w-7xl items-center lg:grid-cols-2 lg:gap-12 lg:px-12">
      <div className="intro-stage mx-auto lg:order-2">
        <PortraitCanvas
          portrait={portrait}
          mode="film"
          loop
          motion={motion}
          label={`Portrait of ${name} written with “I love you” in sixty languages`}
        />
      </div>
      <m.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.1, ease: "easeOut" }}
        className="relative z-10 -mt-10 px-6 pb-10 text-center lg:mt-0 lg:px-0 lg:pb-0 lg:text-left"
      >
        <p className="font-display text-2xl italic text-primary">For {name}</p>
        <h1 className="mt-2 text-balance font-display text-[2.6rem] leading-[1.02] text-foreground sm:text-6xl lg:text-7xl">
          Some feelings are too beautiful for just one language.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-pretty text-base text-accent-foreground lg:mx-0 lg:text-lg">
          Discover a portrait created from love, written in 60 languages.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2 sm:flex-row sm:justify-center lg:justify-start">
          <Button variant="gold" size="xl" onClick={onCreate}>
            Create Your Portrait
          </Button>
          <Button variant="ghost" size="xl" onClick={onWatch}>
            <Play /> Watch {name}’s film
          </Button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">A little piece of art, made just for someone special.</p>
      </m.div>
    </section>
  );
}
