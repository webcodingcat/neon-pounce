// sfc32: the only source of chance in the game. Its state is four uint32
// values, so it can be saved with the game and restored exactly.

export type RngState = [number, number, number, number];

export interface Rng {
  /** Uniform in [0, 1). */
  next(): number;
  /** Uniform integer in 0..n-1. */
  int(n: number): number;
  state(): RngState;
}

export function rngFromState(s: RngState): Rng {
  let [a, b, c, d] = s;
  const next = (): number => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n: number) => Math.floor(next() * n),
    state: () => [a >>> 0, b >>> 0, c >>> 0, d >>> 0],
  };
}

// Number of outputs discarded after seeding, so that similar seeds diverge.
const WARM_UP = 15;

export function createRng(seed: number): Rng {
  const s = seed >>> 0;
  const rng = rngFromState([0x9e3779b9, 0x243f6a88, 0xb7e15162, s]);
  for (let i = 0; i < WARM_UP; i++) rng.next();
  return rng;
}
