import { RefObject } from "react";
import { Button } from "@/components/ui/button";
import type { SongStatus } from "@/utils/youtubeMusic";

interface Props {
  hostRef: RefObject<HTMLDivElement | null>;
  title: string;
  status: SongStatus;
  youtube: boolean;
  onToggle: () => void;
  videoId: string | null;
}

/** The song's own player, kept small and off to the side so it never covers the portrait. */
export function NowPlaying({ hostRef, title, status, youtube, onToggle, videoId }: Props) {
  const message = title === "No music" ? "A quiet portrait, just for them." : status === "playing" ? "Playing" : status === "loading" ? "Loading song…" : status === "restricted" ? "This upload blocks playback outside YouTube. Choose another song or open it on YouTube." : status === "error" ? "YouTube couldn’t play this song. Retry or choose another link." : status === "blocked" ? "Tap play in the video to start the song." : status === "paused" ? "Paused" : "Music starts after your first tap.";
  return (
    <div className="mx-auto w-fit max-w-full px-3 pt-20">
      <div className="rounded-2xl border border-border/70 bg-card/85 p-3">
        <div ref={hostRef} data-testid="song-player" className={youtube ? "h-[200px] w-[320px] max-w-full overflow-hidden rounded-xl" : "hidden"} />
        <div className="mt-2 flex max-w-80 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-base italic">{title}</p>
            <p role="status" className="text-xs text-muted-foreground">{message}</p>
          </div>
          {title !== "No music" && <Button variant="ghost" size="sm" onClick={onToggle}>{status === "playing" ? "Pause song" : status === "error" || status === "restricted" ? "Retry song" : "Play song"}</Button>}
        </div>
        {videoId && (status === "restricted" || status === "error") && <a className="mt-2 block text-sm text-primary underline" href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer">Open song on YouTube</a>}
      </div>
    </div>
  );
}
