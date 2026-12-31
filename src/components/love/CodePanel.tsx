import type { FilmTick } from "./PortraitCanvas";

type Token = [text: string, tone: "fn" | "key" | "plain"];
const TONES = { fn: "text-code-fn", key: "text-code-key", plain: "text-foreground" } as const;

/** The little program that "writes" the portrait, typed in step with the film. */
export function CodePanel({ tick, name }: { tick: FilmTick | null; name: string }) {
  const t = tick?.time ?? 0;
  const touch = tick?.touchAt ?? 8;
  const end = tick?.endAt ?? 14;
  const lines: { from: number; to: number; tokens: Token[] }[] = [
    { from: 0, to: 0.6, tokens: [["type", "fn"], ["('I love you')", "plain"]] },
    { from: 0.7, to: 1.8, tokens: [["const", "key"], [" words = ", "plain"], ["inEveryLanguage", "fn"], ["(60)", "plain"]] },
    { from: 2.2, to: 3.6, tokens: [["camera.", "plain"], ["pullOut", "fn"], ["({ slowly: true })", "plain"]] },
    { from: 4.1, to: 5.4, tokens: [["words.", "plain"], ["turnInto", "fn"], ["(", "plain"], [name ? `'${name}'` : "you", "key"], [")", "plain"]] },
    { from: touch, to: touch + 1.8, tokens: [["touch", "fn"], ["(", "plain"], ["eyes, lips", "key"], [").", "plain"], ["glow", "fn"], ["()", "plain"]] },
    { from: end, to: end + 1, tokens: [["keep", "fn"], ["(", "plain"], ["forever", "key"], [")", "plain"]] },
  ];
  const active = lines.reduce((a, l, i) => (t >= l.from ? i : a), 0);

  return (
    <div aria-hidden className="w-full overflow-hidden rounded-xl border border-border bg-card font-mono text-[13px] sm:text-sm">
      <div className="flex justify-between gap-3 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span className="truncate">for-{name ? name.toLowerCase().replace(/\s+/g, "-") : "you"}.ts</span>
        <span className="shrink-0 tabular-nums">{(tick?.count ?? 1).toLocaleString("en")} “I love you”s</span>
      </div>
      <div className="h-38 py-2">
        {lines.map((l, i) => {
          if (i > active) return null;
          const total = l.tokens.reduce((n, [s]) => n + s.length, 0);
          let left = Math.round(Math.min(1, Math.max(0, (t - l.from) / (l.to - l.from))) * total);
          return (
            <div key={l.from} className={`flex h-[1.4rem] items-center whitespace-pre px-4 ${i === active ? "bg-secondary" : ""}`}>
              <span className="w-6 shrink-0 text-xs text-muted-foreground">{i + 1}</span>
              {l.tokens.map(([s, tone], j) => {
                const part = s.slice(0, Math.max(0, left));
                left -= s.length;
                return <span key={j} className={TONES[tone]}>{part}</span>;
              })}
              {i === active && <span className="ml-px h-4 w-px animate-pulse bg-foreground" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
