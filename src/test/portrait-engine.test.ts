import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/data/languages";
import { validatePhoto } from "@/hooks/useImageUpload";
import { ART_H, autoContrast } from "@/utils/imageProcessing";
import { layoutWords } from "@/utils/typographyEngine";

const widths = LANGUAGES.map((l) => l.phrase.length * 0.5);

describe("portrait engine", () => {
  it("holds exactly sixty different languages", () => {
    expect(new Set(LANGUAGES.map((l) => l.name)).size).toBe(60);
  });

  it("uses all sixty languages in one portrait", () => {
    const words = layoutWords({ widths, detail: () => 0, density: 0.5 });
    expect(new Set(words.map((w) => w.lang)).size).toBe(60);
  });

  it("writes detailed areas in smaller words than plain ones", () => {
    const words = layoutWords({ widths, detail: (_x, y) => (y < ART_H / 2 ? 1 : 0), density: 0.5 });
    const top = words.filter((w) => w.y < ART_H * 0.4);
    const bottom = words.filter((w) => w.y > ART_H * 0.6);
    expect(Math.max(...top.map((w) => w.h))).toBeLessThan(Math.min(...bottom.map((w) => w.h)));
  });

  it("uses more words at a higher density", () => {
    const count = (density: number) => layoutWords({ widths, detail: () => 0.2, density }).length;
    expect(count(1)).toBeGreaterThan(count(0));
  });

  it("stretches a flat photo to the full tonal range", () => {
    const out = autoContrast(Float32Array.from({ length: 1000 }, (_, i) => 0.4 + (i / 1000) * 0.2));
    expect(out[0]).toBe(0);
    expect(out[999]).toBe(1);
  });

  it("accepts only JPG, PNG and WEBP photos", () => {
    const file = (type: string) => new File(["x"], "photo", { type });
    expect(validatePhoto(file("image/webp"))).toBeNull();
    expect(validatePhoto(file("image/gif"))).not.toBeNull();
    expect(validatePhoto(file("application/pdf"))).not.toBeNull();
  });
});
