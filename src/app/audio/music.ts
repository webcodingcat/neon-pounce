// The music (SPEC "Sound"): two chiptune-arcade loops in A minor over Am-G-F-E,
// synthesised with square and triangle oscillators and filtered noise; no pads and no
// sawtooth anywhere. The game loop has a short pitch-dropping kick on every beat, a noise
// snare on 2 and 4, a triangle bass and a square arpeggio in eighths; tempo and layers
// rise with the level (from level 4 the bass jumps between root and octave in
// sixteenths, from 7 a second, higher arpeggio, from 10 the main arpeggio in sixteenths;
// no hi-hat), plus a short high square tick on every sixteenth while time runs
// short. The menu loop is calm: a slow square arpeggio in eighths and a triangle bass on
// the beat, no percussion. A lookahead scheduler on the audio clock (RESEARCH "Web Audio
// on phones" 4, E9) places every note that starts within the next LOOKAHEAD seconds;
// audio time never drives game logic.

export type MusicLayer = "bassOctaves" | "arp2" | "fastArp";

export interface Music {
  /** Starts the game loop at the tempo and layers of `level` from bar 1. */
  start(level: number): void;
  /** Starts the calm menu loop (about 90 bpm, square arpeggio and triangle bass, no percussion) from bar 1. */
  startMenu(): void;
  /** Tempo and layers of `level` from the next bar on; no-op unless the game loop plays. */
  setLevel(level: number): void;
  /** Short high square tick on every sixteenth from the next step on; game loop only. */
  setUrgent(urgent: boolean): void;
  /** Stops the scheduler timer and every voice it started; safe when stopped. */
  stop(): void;
  readonly playing: boolean;
}

const BPM_START = 120;
const BPM_TOP = 140;
const TOP_LEVEL = 12;
const MENU_BPM = 90;

/** Beats per minute: 120 at level 1 rising linearly to 140 at level 12, 140 beyond. */
export function tempoFor(level: number): number {
  const clamped = Math.min(Math.max(level, 1), TOP_LEVEL);
  return BPM_START + ((BPM_TOP - BPM_START) * (clamped - 1)) / (TOP_LEVEL - 1);
}

/** The level from which each layer plays, in the order of `MusicLayer`. */
const LAYER_FROM: readonly (readonly [MusicLayer, number])[] = [
  ["bassOctaves", 4],
  ["arp2", 7],
  ["fastArp", 10],
];

/** The game layers playing at `level`: bass octave sixteenths from 4, second arpeggio from 7, sixteenth arpeggio from 10. */
export function layersFor(level: number): readonly MusicLayer[] {
  return LAYER_FROM.filter(([, from]) => level >= from).map(([layer]) => layer);
}

const TICK_MS = 25;
const LOOKAHEAD = 0.1;
const STEPS_PER_BAR = 16; // sixteenth notes
/** Music sits well below the effects, which play at full gain. */
const MUSIC_GAIN = 0.3;

interface Chord {
  root: number;
  triad: readonly number[];
}

/** One chord per bar: Am, G, F, E (i, VII, VI, V with the major dominant); MIDI root and triad. */
const CHORDS: readonly Chord[] = [
  { root: 45, triad: [0, 3, 7] },
  { root: 43, triad: [0, 4, 7] },
  { root: 41, triad: [0, 4, 7] },
  { root: 40, triad: [0, 4, 7] },
];
/** Main arpeggio on eighth notes over the triad; 3 is the root an octave up. */
const ARP8 = [0, 1, 2, 3, 2, 1, 2, 1];
/** Main arpeggio on sixteenth notes (layer "fastArp"). */
const ARP16 = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 3, 2, 1, 2, 1];
/** Second, higher arpeggio on eighth notes (layer "arp2"): a falling counter-line. */
const ARP2 = [3, 2, 1, 2, 3, 2, 1, 0];
/** Slow menu arpeggio on eighth notes. */
const MENU_ARP = [0, 1, 2, 1, 3, 2, 1, 2];

function freq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** MIDI note of arpeggio index `arp` over `chord`; 3 is the root an octave up. */
function arpNote(chord: Chord, arp: number): number {
  return chord.root + (arp === 3 ? 12 : (chord.triad[arp] ?? 0));
}

/**
 * Both loops synthesised with oscillators and noise into `out` through a music gain
 * quieter than the effects. A timer about every 25 ms schedules every note that starts
 * before ctx.currentTime + about 100 ms (lookahead, never one note per tick, E9);
 * audio time never drives game logic.
 */
export function createMusic(ctx: BaseAudioContext, out: AudioNode): Music {
  const bus = ctx.createGain();
  bus.gain.value = MUSIC_GAIN;
  bus.connect(out);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const voices = new Set<AudioScheduledSourceNode>();
  let timer: ReturnType<typeof setInterval> | null = null;
  let step = 0;
  let nextTime = 0;
  let mode: "game" | "menu" = "game";
  let bpm = BPM_START;
  let level = 1;
  let pendingLevel = 1;
  let layers: readonly MusicLayer[] = [];
  let urgent = false;

  function track(source: AudioScheduledSourceNode, nodes: AudioNode[]): void {
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      for (const node of nodes) node.disconnect();
    };
  }

  /** A gain envelope from `t` with a linear attack and exponential decay to silence. */
  function envelope(t: number, peak: number, attack: number, length: number): GainNode {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(bus);
    return g;
  }

  /** One square or triangle note through a lowpass that takes the harshest edge off. */
  function tone(
    type: "square" | "triangle",
    midi: number,
    t: number,
    length: number,
    peak: number,
    cutoff: number,
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const g = envelope(t, peak, 0.003, length);
    osc.connect(filter).connect(g);
    osc.start(t);
    osc.stop(t + length + 0.02);
    track(osc, [osc, filter, g]);
  }

  /** A burst of filtered noise: the snare. */
  function hit(t: number, type: BiquadFilterType, cutoff: number, peak: number, length: number) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = cutoff;
    const g = envelope(t, peak, 0.001, length);
    src.connect(filter).connect(g);
    src.start(t);
    src.stop(t + length + 0.02);
    track(src, [src, filter, g]);
  }

  /** Short chiptune kick: a triangle whose pitch drops fast. */
  function kick(t: number): void {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.08);
    const g = envelope(t, 0.9, 0.001, 0.12);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + 0.14);
    track(osc, [osc, g]);
  }

  function scheduleGameStep(index: number, t: number, stepLength: number): void {
    const bar = Math.floor(index / STEPS_PER_BAR) % CHORDS.length;
    const s = index % STEPS_PER_BAR;
    const chord = CHORDS[bar] ?? CHORDS[0];
    if (!chord) return;
    const bassOctaves = layers.includes("bassOctaves");
    const fastArp = layers.includes("fastArp");
    const eighth = s % 2 === 0;

    // Triangle bass: eighths alternating root and octave per eighth, or with "bassOctaves"
    // sixteenths alternating root and octave on every sixteenth.
    if (bassOctaves) {
      tone("triangle", chord.root + (s % 2 === 1 ? 12 : 0), t, stepLength * 0.9, 0.5, 3000);
    } else if (eighth) {
      const octave = Math.floor(s / 2) % 2 === 1 ? 12 : 0;
      tone("triangle", chord.root + octave, t, stepLength * 1.8, 0.5, 3000);
    }
    // Main square arpeggio: eighths, or sixteenths with "fastArp".
    if (fastArp || eighth) {
      const arp = fastArp ? ARP16[s] : ARP8[s / 2];
      const length = stepLength * (fastArp ? 0.8 : 1.6);
      tone("square", arpNote(chord, arp ?? 0) + 24, t, length, 0.07, 3500);
    }

    if (s % 4 === 0) kick(t);
    if (s === 4 || s === 12) hit(t, "bandpass", 2000, 0.45, 0.12);

    if (layers.includes("arp2") && eighth) {
      tone("square", arpNote(chord, ARP2[s / 2] ?? 0) + 36, t, stepLength * 1.2, 0.04, 5000);
    }
    if (urgent) tone("square", s % 4 === 0 ? 93 : 88, t, 0.03, s % 4 === 0 ? 0.1 : 0.06, 8000);
  }

  function scheduleMenuStep(index: number, t: number, stepLength: number): void {
    const bar = Math.floor(index / STEPS_PER_BAR) % CHORDS.length;
    const s = index % STEPS_PER_BAR;
    const chord = CHORDS[bar] ?? CHORDS[0];
    if (!chord) return;

    if (s % 4 === 0) tone("triangle", chord.root, t, stepLength * 3.5, 0.4, 2000);
    if (s % 2 === 0) {
      const note = arpNote(chord, MENU_ARP[s / 2] ?? 0) + 24;
      tone("square", note, t, stepLength * 1.8, 0.04, 1800);
    }
  }

  function tick(): void {
    const horizon = ctx.currentTime + LOOKAHEAD;
    while (nextTime < horizon) {
      if (mode === "game" && step % STEPS_PER_BAR === 0 && pendingLevel !== level) {
        level = pendingLevel;
        bpm = tempoFor(level);
        layers = layersFor(level);
      }
      const stepLength = 60 / bpm / 4;
      if (mode === "game") scheduleGameStep(step, nextTime, stepLength);
      else scheduleMenuStep(step, nextTime, stepLength);
      nextTime += stepLength;
      step = (step + 1) % (STEPS_PER_BAR * CHORDS.length);
    }
  }

  function stop(): void {
    if (timer !== null) clearInterval(timer);
    timer = null;
    for (const voice of voices) {
      try {
        voice.stop();
      } catch {
        // Already stopped.
      }
    }
    voices.clear();
  }

  function run(): void {
    step = 0;
    nextTime = ctx.currentTime;
    tick();
    timer = setInterval(tick, TICK_MS);
  }

  return {
    start(startLevel: number): void {
      stop();
      mode = "game";
      level = pendingLevel = startLevel;
      bpm = tempoFor(level);
      layers = layersFor(level);
      urgent = false;
      run();
    },
    startMenu(): void {
      stop();
      mode = "menu";
      bpm = MENU_BPM;
      urgent = false;
      run();
    },
    setLevel(newLevel: number): void {
      if (timer !== null && mode === "game") pendingLevel = newLevel;
    },
    setUrgent(isUrgent: boolean): void {
      if (timer !== null && mode === "game") urgent = isUrgent;
    },
    stop,
    get playing(): boolean {
      return timer !== null;
    },
  };
}
