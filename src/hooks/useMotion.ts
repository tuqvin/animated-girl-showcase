import { useEffect, useState } from "react";

/** Follows the device's reduced-motion setting until the visitor chooses. */
export function useMotion() {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    setMotion(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return { motion, toggleMotion: () => setMotion((m) => !m) };
}
