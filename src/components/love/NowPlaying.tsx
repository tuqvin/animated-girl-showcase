import { RefObject } from "react";

interface Props {
  hostRef: RefObject<HTMLDivElement | null>;
  title: string;
}

/** The song's own player, kept small and off to the side so it never covers the portrait. */
export function NowPlaying({ hostRef, title }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-4 sm:justify-end sm:px-6">
      <div className="pointer-events-auto w-fit rounded-2xl border border-border/70 bg-card/85 p-2 backdrop-blur-sm">
        <div ref={hostRef} className="h-[90px] w-[160px] overflow-hidden rounded-xl" />
        <p className="px-1 pt-1 font-display text-xs italic text-muted-foreground">{title}</p>
      </div>
    </div>
  );
}
