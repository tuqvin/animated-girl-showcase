import { Music2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";

interface Props {
  on: boolean;
  onToggle: () => void;
}

/** Starts or silences the melody that plays behind every screen. */
export function MusicControl({ on, onToggle }: Props) {
  return (
    <Button
      variant="ghost"
      onClick={onToggle}
      aria-pressed={on}
      title={on ? "Pause the music" : "Play the music"}
    >
      {on ? <Music2 /> : <VolumeX />}
      <span className="hidden sm:inline">{on ? "Music on" : "Music off"}</span>
    </Button>
  );
}
