import { useCallback, useEffect, useRef, useState } from "react";

import { createAmbientMusic, type AmbientMusic } from "@/utils/ambientMusic";
import { createBackgroundSong, type BackgroundSong } from "@/utils/youtubeMusic";

const KEY = "love60:music";

/** "Teri Nazron Ke Sadke" — Wajhi Farooki & Tarun Sharma, the Ruposh OST. */
export const SONG_VIDEO_ID = "4SS5f1eHeU4";
export const SONG_TITLE = "Teri Nazron Ke Sadke";

/**
 * The background song. Browsers only let sound start after a touch or a key, so
 * the first interaction opens it. If YouTube can't be reached, an original
 * melody synthesised on the device takes over instead of silence.
 */
export function useBackgroundMusic() {
  const [on, setOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const song = useRef<BackgroundSong | null>(null);
  const melody = useRef<AmbientMusic | null>(null);

  useEffect(() => {
    if (window.localStorage.getItem(KEY) === "off") setOn(false);
  }, []);

  useEffect(() => {
    if (!on) {
      song.current?.pause();
      melody.current?.stop();
      setPlaying(false);
      return;
    }

    let cancelled = false;

    const open = () => {
      if (song.current) {
        song.current.play();
        setPlaying(true);
        return;
      }
      if (melody.current) {
        melody.current.start();
        setPlaying(true);
        return;
      }

      const host = hostRef.current;
      if (host) {
        // YouTube's own player swaps the element it is given, so it gets a node
        // React never hears about; the card around it stays React's.
        const slot = document.createElement("div");
        host.appendChild(slot);
        createBackgroundSong(SONG_VIDEO_ID, slot)
          .then((next) => {
            if (cancelled) {
              next.dispose();
              return;
            }
            song.current = next;
            next.play();
            setPlaying(true);
          })
          .catch(() => {
            slot.remove();
            if (cancelled) return;
            melody.current = createAmbientMusic();
            melody.current?.start();
            setPlaying(true);
          });
        return;
      }

      melody.current = createAmbientMusic();
      melody.current?.start();
      setPlaying(true);
    };

    window.addEventListener("pointerdown", open, { once: true });
    window.addEventListener("keydown", open, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", open);
      window.removeEventListener("keydown", open);
    };
  }, [on]);

  useEffect(
    () => () => {
      song.current?.dispose();
      melody.current?.dispose();
    },
    [],
  );

  const toggle = useCallback(() => {
    const next = !on;
    window.localStorage.setItem(KEY, next ? "on" : "off");
    setOn(next);
  }, [on]);

  return { on, playing, toggle, hostRef };
}
