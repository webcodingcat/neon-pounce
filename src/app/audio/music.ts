// The synthwave loop (SPEC "Sound"): bass, arpeggio, pad and drums in A minor,
// synthesised with oscillators and filtered noise. A lookahead scheduler on the
// audio clock (RESEARCH "Web Audio on phones" 4, E9) places every note that starts
// within the next LOOKAHEAD seconds; audio time never drives game logic.

export interface Music {
  /** Starts the loop at the tempo of `level`; scheduling starts at ctx.currentTime. */
  start(level: number): void;
  /** Changes the tempo from the next bar on; no-op when stopped. */
  setLevel(level: number): void;
  /** Stops the scheduler timer and every voice it started; safe when stopped. */
  stop(): void;
  readonly playing: boolean;
}

const BPM_START = 110;
const BPM_TOP = 130;
const TOP_LEVEL = 12;

/** Beats per minute: 110 at level 1 rising linearly to 130 at level 12, 130 beyond. */
export function tempoFor(level: number): number {
  const clamped = Math.min(Math.max(level, 1), TOP_LEVEL);
  return BPM_START + ((BPM_TOP - BPM_START) * (clamped - 1)) / (TOP_LEVEL - 1);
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
const KICK_STEPS = new Set([0, 4, 8, 12]);
const SNARE_STEPS = new Set([4, 12]);

function freq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * Bass, arpeggio, pad and drums synthesised with oscillators and noise into `out`
 * through a music gain quieter than the effects. A timer about every 25 ms schedules
 * every note that starts before ctx.currentTime + about 100 ms (lookahead, never one
 * note per tick, E9); audio time never drives game logic.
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
  let bpm = BPM_START;
  let pendingBpm = BPM_START;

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

  function scheduleStep(index: number, t: number, stepLength: number): void {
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
    const arp = ARP[s] ?? 0;
    const interval = arp === 3 ? 12 : (chord.triad[arp] ?? 0);
    tone("square", chord.root + 24 + interval, t, stepLength * 0.9, 0.08, 0.004, 2500);

    if (KICK_STEPS.has(s)) kick(t);
    if (SNARE_STEPS.has(s)) hit(t, "bandpass", 1800, 0.4, 0.15);
    if (s % 2 === 1) hit(t, "highpass", 7000, 0.12, 0.05);
  }

  function tick(): void {
    const horizon = ctx.currentTime + LOOKAHEAD;
    while (nextTime < horizon) {
      if (step % STEPS_PER_BAR === 0) bpm = pendingBpm;
      const stepLength = 60 / bpm / 4;
      scheduleStep(step, nextTime, stepLength);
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

  return {
    start(level: number): void {
      stop();
      bpm = pendingBpm = tempoFor(level);
      step = 0;
      nextTime = ctx.currentTime;
      tick();
      timer = setInterval(tick, TICK_MS);
    },
    setLevel(level: number): void {
      if (timer !== null) pendingBpm = tempoFor(level);
    },
    stop,
    get playing(): boolean {
      return timer !== null;
    },
  };
}
