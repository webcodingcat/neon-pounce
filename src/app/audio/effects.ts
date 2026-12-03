// The seven sound effects (SPEC "Sound"), synthesised as short one-shots with
// oscillators and noise into a given output node. They play at full level, well
// above the music bus, so a game event is always heard over the loop.

export interface Effects {
  placement(): void;
  mistap(): void;
  discard(): void;
  /** Ring clear; every combo step after the first raises the pitch by COMBO_STEP semitones. */
  clear(combo: number): void;
  singleColour(): void;
  lifeLost(): void;
  gameOver(): void;
}

/** Semitones the clear sound rises per combo step, capped so it stays pleasant. */
const COMBO_STEP = 2;
const COMBO_CAP = 8;

function ratio(semitones: number): number {
  return 2 ** (semitones / 12);
}

export function createEffects(ctx: BaseAudioContext, out: AudioNode): Effects {
  /** A gain envelope from `t`: linear attack, exponential decay to silence. */
  function envelope(t: number, peak: number, attack: number, length: number): GainNode {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(out);
    return g;
  }

  /** One oscillator voice gliding from `from` to `to` Hz, started `delay` s from now. */
  function voice(
    type: OscillatorType,
    from: number,
    to: number,
    length: number,
    peak: number,
    delay = 0,
  ): void {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length);
    const g = envelope(t, peak, 0.005, length);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + length + 0.02);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  /** Filtered noise burst, started `delay` s from now. */
  function noise(
    type: BiquadFilterType,
    from: number,
    to: number,
    length: number,
    peak: number,
    delay = 0,
  ): void {
    const t = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    const g = envelope(t, peak, 0.003, length);
    src.connect(filter).connect(g);
    src.start(t);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      g.disconnect();
    };
  }

  return {
    placement(): void {
      voice("triangle", 880, 1320, 0.08, 0.5);
      voice("sine", 1760, 1760, 0.05, 0.2);
    },
    mistap(): void {
      voice("square", 160, 90, 0.18, 0.35);
      voice("square", 168, 95, 0.18, 0.25);
    },
    discard(): void {
      noise("bandpass", 3000, 300, 0.25, 0.6);
    },
    clear(combo: number): void {
      const up = ratio(Math.min(Math.max(combo - 1, 0) * COMBO_STEP, COMBO_CAP * COMBO_STEP));
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        voice("sawtooth", f * up, f * up, 0.22, 0.25, i * 0.04);
      });
      noise("highpass", 6000, 2000, 0.3, 0.2);
    },
    singleColour(): void {
      const notes = [783.99, 987.77, 1174.66, 1567.98, 2349.32];
      notes.forEach((f, i) => {
        voice("square", f, f, 0.3, 0.2, i * 0.05);
        voice("sine", f * 2, f * 2, 0.25, 0.12, i * 0.05);
      });
      noise("highpass", 8000, 4000, 0.5, 0.25);
    },
    lifeLost(): void {
      voice("sawtooth", 440, 110, 0.5, 0.45);
      voice("sawtooth", 446, 112, 0.5, 0.3);
    },
    gameOver(): void {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((f, i) => {
        voice("sawtooth", f, f * 0.97, 0.35, 0.4, i * 0.22);
      });
      voice("sine", 65.41, 40, 1.4, 0.6, 0.66);
    },
  };
}
