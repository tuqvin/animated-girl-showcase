/**
 * An original ghazal-mood melody, synthesised live in the browser with the Web
 * Audio API. No audio file is downloaded, uploaded or stored: every sound comes
 * from oscillators running on the visitor's own device.
 */

/** Sa of the line, Bb3 — a warm register for a slow, yearning phrase. */
const SA = 233.08;
const BPM = 58;
const BEAT = 60 / BPM;

/**
 * Kafi thaat: Sa Re ga Ga Ma Pa Dha ni. The komal ga and komal ni are what
 * give the line its ache.
 */
const KAFI = [0, 2, 3, 4, 5, 7, 9, 10] as const;

interface Note {
  /** Scale degree; 8 is Sa one octave up, -1 is ni one octave down. */
  d: number;
  /** Beats held. */
  b: number;
  /** Loudness, 0 to 1. */
  v: number;
}

const n = (d: number, b: number, v = 1): Note => ({ d, b, v });

/**
 * A sixteen-bar original line — a question, an answer, a lift, a settle.
 * Written for this app; not a transcription of any existing song.
 */
const PHRASE: Note[] = [
  // question
  n(0, 2, 0.8), n(1, 1), n(3, 1), n(5, 2), n(6, 1), n(7, 1), n(8, 4, 0.95),
  // answer
  n(8, 2, 0.9), n(7, 1), n(6, 1), n(5, 2), n(4, 1), n(3, 1), n(1, 2), n(0, 4, 0.85),
  // lift
  n(5, 2), n(6, 1), n(7, 1), n(8, 2), n(9, 1, 0.9), n(7, 1), n(6, 2), n(5, 4),
  // settle
  n(3, 1), n(1, 1), n(0, 2), n(-1, 1), n(-2, 1), n(0, 5, 0.75),
];

/** Degree -> Hertz, wrapping the thaat across octaves. */
export function freqOf(degree: number): number {
  const octave = Math.floor(degree / KAFI.length);
  const index = ((degree % KAFI.length) + KAFI.length) % KAFI.length;
  return SA * 2 ** ((KAFI[index] ?? 0) / 12 + octave);
}

/** A short room to hang the notes in, built from decaying noise. */
function makeImpulse(ctx: AudioContext): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * 3.2));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let c = 0; c < 2; c += 1) {
    const channel = buffer.getChannelData(c);
    for (let i = 0; i < length; i += 1) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
    }
  }
  return buffer;
}

/** One plucked note: a triangle body with a thin octave shimmer on top. */
function pluck(ctx: AudioContext, bus: GainNode, hz: number, at: number, hold: number, vel: number) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(vel, at + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.7, hold * 1.7));
  env.connect(bus);

  const body = ctx.createOscillator();
  body.type = "triangle";
  body.frequency.value = hz;

  const shimmer = ctx.createOscillator();
  shimmer.type = "sine";
  shimmer.frequency.value = hz * 2.004;

  const shimmerLevel = ctx.createGain();
  shimmerLevel.gain.value = 0.22;

  body.connect(env);
  shimmer.connect(shimmerLevel);
  shimmerLevel.connect(env);

  body.start(at);
  shimmer.start(at);
  body.stop(at + hold * 2 + 0.2);
  shimmer.stop(at + hold * 2 + 0.2);
}

/** A tanpura-like drone under the whole line: Sa, Pa, Sa, breathing slowly. */
function startDrone(ctx: AudioContext, bus: GainNode) {
  const level = ctx.createGain();
  level.gain.value = 0.05;
  level.connect(bus);

  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 520;
  warm.connect(level);

  for (const semitone of [0, 7, 12]) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = (SA / 2) * 2 ** (semitone / 12);
    osc.detune.value = Math.random() * 6 - 3;
    osc.connect(warm);
    osc.start();
  }

  const swell = ctx.createOscillator();
  swell.type = "sine";
  swell.frequency.value = 1 / 11;
  const depth = ctx.createGain();
  depth.gain.value = 0.02;
  swell.connect(depth);
  depth.connect(level.gain);
  swell.start();
}

export interface AmbientMusic {
  /** Opens the loop. Safe to call again after stop(). */
  start(): void;
  /** Fades out without tearing the graph down. */
  stop(): void;
  dispose(): void;
}

/** Returns null on a browser with no Web Audio, so the app simply stays silent. */
export function createAmbientMusic(): AmbientMusic | null {
  const Ctor = typeof window === "undefined" ? undefined : window.AudioContext;
  if (typeof Ctor !== "function") return null;

  let ctx: AudioContext;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }

  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2600;
  tone.Q.value = 0.6;
  tone.connect(master);

  const room = ctx.createConvolver();
  room.buffer = makeImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.45;
  room.connect(wet);
  wet.connect(master);

  const voice = ctx.createGain();
  voice.gain.value = 1;
  voice.connect(tone);
  voice.connect(room);

  startDrone(ctx, voice);

  let timer: number | undefined;
  let next = 0;
  let index = 0;

  const schedule = () => {
    const horizon = ctx.currentTime + 0.8;
    while (next < horizon) {
      const note = PHRASE[index % PHRASE.length];
      const hold = (note?.b ?? 1) * BEAT;
      if (note) pluck(ctx, voice, freqOf(note.d), next, hold, note.v);
      next += hold;
      index += 1;
    }
  };

  return {
    start() {
      if (ctx.state === "suspended") void ctx.resume();
      if (timer !== undefined) return;
      const now = ctx.currentTime;
      next = now + 0.2;
      index = 0;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.linearRampToValueAtTime(0.28, now + 3.5);
      schedule();
      timer = window.setInterval(schedule, 140);
    },
    stop() {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.9);
    },
    dispose() {
      if (timer !== undefined) window.clearInterval(timer);
      void ctx.close();
    },
  };
}
