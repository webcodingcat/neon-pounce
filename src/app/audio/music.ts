// The music (SPEC "Sound"): two loops in A minor synthesised with oscillators and
// filtered noise. The game loop is synthwave with bass, arpeggio, pad and drums whose
// tempo and layers rise with the level, plus a driving tick while time runs short;
// the menu loop is calm, pad and soft arpeggio without drums. A lookahead scheduler
// on the audio clock (RESEARCH "Web Audio on phones" 4, E9) places every note that
// starts within the next LOOKAHEAD seconds; audio time never drives game logic.

export type MusicLayer = "hihat" | "arp2" | "pulseBass";

export interface Music {
  /** Starts the game loop at the tempo and layers of `level` from bar 1. */
  start(level: number): void;
  /** Starts the calm menu loop (about 90 bpm, pad and soft arpeggio, no drums) from bar 1. */
  startMenu(): void;
  /** Tempo and layers of `level` from the next bar on; no-op unless the game loop plays. */
  setLevel(level: number): void;
  /** Driving tick on every sixteenth from the next step on; game loop only. */
  setUrgent(urgent: boolean): void;
  /** Stops the scheduler timer and every voice it started; safe when stopped. */
  stop(): void;
  readonly playing: boolean;
}

const BPM_START = 110;
const BPM_TOP = 150;
const TOP_LEVEL = 12;
const MENU_BPM = 90;

/** Beats per minute: 110 at level 1 rising linearly to 150 at level 12, 150 beyond. */
export function tempoFor(level: number): number {
  const clamped = Math.min(Math.max(level, 1), TOP_LEVEL);
  return BPM_START + ((BPM_TOP - BPM_START) * (clamped - 1)) / (TOP_LEVEL - 1);
}

/** The level from which each layer plays, in the order of `MusicLayer`. */
const LAYER_FROM: readonly (readonly [MusicLayer, number])[] = [
  ["hihat", 4],
  ["arp2", 7],
  ["pulseBass", 10],
];

/** The game layers playing at `level`: hi-hat from 4, second arpeggio from 7, pulsing bass from 10. */
export function layersFor(level: number): readonly MusicLayer[] {
  return LAYER_FROM.filter(([, from]) => level >= from).map(([layer]) => layer);
}

const TICK_MS = 25;
const LOOKAHEAD = 0.1;
const STEPS_PER_BAR = 16; // sixteenth notes
/** Music sits well below the effects, which play at full gain. */
const MUSIC_GAIN = 0.3;

/** One chord per bar: Am, F, C, G (i, VI, III, VII of A minor); MIDI root and triad. */
const CHORDS: readonly { root: number; triad: readonly number[] }[] = [
  { root: 45, triad: [0, 3, 7] },
  { root: 41, triad: [0, 4, 7] },
  { root: 48, triad: [0, 4, 7] },
  { root: 43, triad: [0, 4, 7] },
];
/** Arpeggio over the triad per sixteenth; 3 is the root an octave up. */
const ARP = [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1, 0, 1, 2, 3];
/** Second, higher arpeggio (layer "arp2"): a falling counter-line an octave above. */
const ARP2 = [3, 2, 1, 2, 3, 2, 1, 0, 3, 2, 1, 2, 3, 2, 1, 0];
/** Soft menu arpeggio on eighth notes over the triad. */
const MENU_ARP = [0, 1, 2, 3, 2, 1, 2, 1];
const KICK_STEPS = new Set([0, 4, 8, 12]);
const SNARE_STEPS = new Set([4, 12]);

function freq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** MIDI note of arpeggio index `arp` over `chord`; 3 is the root an octave up. */
function arpNote(chord: { root: number; triad: readonly number[] }, arp: number): number {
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

  function tone(
    type: OscillatorType,
    midi: number,
    t: number,
    length: number,
    peak: number,
    attack: number,
    cutoff: number,
    detune = 0,
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq(midi);
    osc.detune.value = detune;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const g = envelope(t, peak, attack, length);
    osc.connect(filter).connect(g);
    osc.start(t);
    osc.stop(t + length + 0.02);
    track(osc, [osc, filter, g]);
  }

  function hit(t: number, type: BiquadFilterType, cutoff: number, peak: number, length: number) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = cutoff;
    const g = envelope(t, peak, 0.002, length);
    src.connect(filter).connect(g);
    src.start(t);
    src.stop(t + length + 0.02);
    track(src, [src, filter, g]);
  }

  function kick(t: number): void {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = envelope(t, 0.9, 0.002, 0.25);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + 0.27);
    track(osc, [osc, g]);
  }

  /** Sidechain-style pump: a bass note that swells over one beat and cuts at the next kick. */
  function pump(midi: number, t: number, beat: number): void {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + beat * 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + beat);
    g.connect(bus);
    osc.connect(filter).connect(g);
    osc.start(t);
    osc.stop(t + beat + 0.02);
    track(osc, [osc, filter, g]);
  }

  function scheduleGameStep(index: number, t: number, stepLength: number): void {
    const bar = Math.floor(index / STEPS_PER_BAR) % CHORDS.length;
    const s = index % STEPS_PER_BAR;
    const chord = CHORDS[bar] ?? CHORDS[0];
    if (!chord) return;

    if (s === 0) {
      const barLength = stepLength * STEPS_PER_BAR;
      for (const interval of chord.triad) {
        tone("sawtooth", chord.root + 12 + interval, t, barLength, 0.06, 0.3, 1200, -7);
        tone("sawtooth", chord.root + 12 + interval, t, barLength, 0.06, 0.3, 1200, 7);
      }
    }
    if (s % 2 === 0) {
      const octave = s % 4 === 2 ? 12 : 0;
      tone("sawtooth", chord.root - 12 + octave, t, stepLength * 1.8, 0.35, 0.005, 500);
    }
    tone("square", arpNote(chord, ARP[s] ?? 0) + 24, t, stepLength * 0.9, 0.08, 0.004, 2500);

    if (KICK_STEPS.has(s)) kick(t);
    if (SNARE_STEPS.has(s)) hit(t, "bandpass", 1800, 0.4, 0.15);
    if (s % 2 === 1) hit(t, "highpass", 7000, 0.12, 0.05);

    if (layers.includes("hihat") && s % 2 === 0) hit(t, "highpass", 9000, 0.09, 0.03);
    if (layers.includes("arp2")) {
      tone("square", arpNote(chord, ARP2[s] ?? 0) + 36, t, stepLength * 0.7, 0.05, 0.003, 4000);
    }
    if (layers.includes("pulseBass") && s % 4 === 0) pump(chord.root - 12, t, stepLength * 4);
    if (urgent) {
      tone("square", s % 4 === 0 ? 93 : 88, t, 0.035, s % 4 === 0 ? 0.12 : 0.07, 0.001, 6000);
    }
  }

  function scheduleMenuStep(index: number, t: number, stepLength: number): void {
    const bar = Math.floor(index / STEPS_PER_BAR) % CHORDS.length;
    const s = index % STEPS_PER_BAR;
    const chord = CHORDS[bar] ?? CHORDS[0];
    if (!chord) return;

    if (s === 0) {
      const barLength = stepLength * STEPS_PER_BAR;
      for (const interval of chord.triad) {
        tone("triangle", chord.root + 12 + interval, t, barLength * 1.1, 0.07, 0.8, 900, -5);
        tone("triangle", chord.root + 12 + interval, t, barLength * 1.1, 0.07, 0.8, 900, 5);
      }
    }
    if (s % 2 === 0) {
      const note = arpNote(chord, MENU_ARP[s / 2] ?? 0) + 24;
      tone("sine", note, t, stepLength * 3, 0.07, 0.02, 1800);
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
