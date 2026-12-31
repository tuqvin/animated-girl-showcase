import { Music2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SongStatus } from "@/utils/youtubeMusic";

interface Props {
  status: SongStatus;
  onToggle: () => void;
  disabled: boolean;
}

/** Starts or silences the melody that plays behind every screen. */
export function MusicControl({ status, onToggle, disabled }: Props) {
  const on = status === "playing";
  return (
    <Button
      variant="ghost"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={on}
      aria-label={on ? "Pause music" : status === "error" || status === "restricted" ? "Retry music" : "Play music"}
      title={on ? "Pause the music" : "Play the music"}
    >
      {on ? <Music2 /> : <VolumeX />}
      <span className="hidden sm:inline">{on ? "Music on" : "Music off"}</span>
    </Button>
  );
}
