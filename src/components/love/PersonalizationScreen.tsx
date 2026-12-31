import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import type { Portrait, PortraitOptions } from "@/utils/portrait";
import type { SongChoice } from "@/utils/songChoice";
import { PortraitCanvas } from "./PortraitCanvas";
import { SongPicker } from "./SongPicker";

export interface Dedication {
  name: string;
  message: string;
}

interface Props {
  portrait: Portrait | null;
  error: string | null;
  options: PortraitOptions;
  dedication: Dedication;
  onOptions: (o: PortraitOptions) => void;
  onDedication: (d: Dedication) => void;
  onReveal: () => void;
  onSkip: () => void;
  onBack: () => void;
  song: SongChoice;
  onSong: (song: SongChoice) => void;
}

const STYLES = [
  ["classic", "Classic typography"],
  ["cinematic", "Soft cinematic"],
  ["vintage", "Vintage paper"],
  ["golden", "Golden elegance"],
] as const;
const PAPERS = [
  ["chocolate", "Deep chocolate", "bg-paper-chocolate"],
  ["cream", "Warm cream", "bg-paper-cream"],
  ["sepia", "Antique sepia", "bg-paper-sepia"],
] as const;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 font-display text-xl">{title}</legend>
      {children}
    </fieldset>
  );
}

export function PersonalizationScreen(p: Props) {
  const { options: o, dedication: d } = p;
  const set = (patch: Partial<PortraitOptions>) => p.onOptions({ ...o, ...patch });
  const choice = (on: boolean) =>
    `min-h-11 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${on ? "border-primary bg-secondary text-foreground" : "border-border text-accent-foreground hover:border-muted-foreground"}`;

  return (
    <section className="mx-auto grid min-h-dvh max-w-6xl items-center gap-8 px-6 pb-10 pt-20 lg:grid-cols-2 lg:gap-14">
      <div>
        <div className="art-stage relative mx-auto max-h-[46dvh] overflow-hidden rounded-lg lg:max-h-[80dvh]">
          <PortraitCanvas portrait={p.portrait} mode="still" motion={false} label="Preview of your portrait" />
          {!p.portrait && (
            <p className="absolute inset-0 grid place-items-center font-display text-xl italic text-accent-foreground">
              {p.error ?? "Gathering the words…"}
            </p>
          )}
        </div>
        {p.portrait && (
          <p className="mt-3 text-center text-sm tabular-nums text-muted-foreground">
            {p.portrait.words.length.toLocaleString("en")} words of love
          </p>
        )}
      </div>
      <div className="space-y-6">
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">Make it theirs.</h1>
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm text-accent-foreground">Their name (optional)</span>
            <Input value={d.name} maxLength={40} className="h-11" onChange={(e) => p.onDedication({ ...d, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-accent-foreground">A few words from you (optional)</span>
            <Textarea value={d.message} maxLength={180} rows={2} onChange={(e) => p.onDedication({ ...d, message: e.target.value })} />
          </label>
        </div>
        <SongPicker song={p.song} onSong={p.onSong} />
        <Group title="Style">
          <div className="grid grid-cols-2 gap-2">
            {STYLES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={o.style === id} className={choice(o.style === id)} onClick={() => set({ style: id })}>
                {label}
              </button>
            ))}
          </div>
        </Group>
        <Group title="Background">
          <div className="grid grid-cols-3 gap-2">
            {PAPERS.map(([id, label, swatch]) => (
              <button key={id} type="button" aria-pressed={o.background === id} className={choice(o.background === id)} onClick={() => set({ background: id })}>
                <span className={`mb-1.5 block h-5 rounded border border-border ${swatch}`} />
                {label}
              </button>
            ))}
          </div>
        </Group>
        <div className="grid gap-6 sm:grid-cols-2">
          <Group title="Text density">
            <Slider aria-label="Text density" className="py-3" min={0} max={1} step={0.05} value={[o.density]} onValueChange={([v]) => set({ density: v ?? 0.6 })} />
          </Group>
          <Group title="Portrait size">
            <Slider aria-label="Portrait size" className="py-3" min={0.75} max={1.4} step={0.01} value={[o.scale]} onValueChange={([v]) => set({ scale: v ?? 1 })} />
          </Group>
        </div>
        <div>
          <Button variant="gold" size="xl" className="w-full" disabled={!p.portrait} onClick={p.onReveal}>
            Reveal the Portrait
          </Button>
          <div className="mt-2 flex justify-center gap-2">
            <Button variant="ghost" onClick={p.onBack}>Back to photo</Button>
            <Button variant="ghost" disabled={!p.portrait} onClick={p.onSkip}>Skip personalization</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
