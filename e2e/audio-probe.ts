// Test-side probe of the app's audio graph (E9, E15). Installed with
// `page.addInitScript` before the app loads: it wraps
// `AudioNode.prototype.connect` and records the node connected to an
// `AudioDestinationNode` as the master, the first node connected to each
// master as its music bus, and every edge between nodes. It wraps `start` of
// the scheduled sources and classifies each started voice by walking the
// graph to the master: through the bus is music, anything else an effect.
// The product gets no hook.
import type { Page } from "@playwright/test";

export interface MasterReading {
  gain: number;
  state: string;
}

export interface VoiceCounts {
  music: number;
  effect: number;
  unknown: number;
  currentTime: number;
  state: string;
}

interface Probe {
  master: AudioNode | null;
  music: number;
  effect: number;
  unknown: number;
}

interface ProbeWindow {
  __audioProbe?: Probe;
}

/** Installs the probe; call before `Game.open`. Tolerates missing Web Audio. */
export async function installAudioProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as ProbeWindow;
    if (
      typeof AudioNode === "undefined" ||
      typeof AudioDestinationNode === "undefined" ||
      typeof AudioScheduledSourceNode === "undefined"
    ) {
      return;
    }
    const probe: Probe = { master: null, music: 0, effect: 0, unknown: 0 };
    w.__audioProbe = probe;
    /** Outgoing edges between audio nodes, as connected (classified at start time). */
    const edges = new Map<AudioNode, Set<AudioNode>>();
    const masters = new Set<AudioNode>();
    const buses = new Map<AudioNode, AudioNode>();

    const connect = AudioNode.prototype.connect as (...args: unknown[]) => unknown;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      const target = args[0];
      if (target instanceof AudioDestinationNode) {
        probe.master = this;
        masters.add(this);
      } else if (target instanceof AudioNode) {
        let out = edges.get(this);
        if (!out) {
          out = new Set();
          edges.set(this, out);
        }
        out.add(target);
        if (masters.has(target) && !buses.has(target)) buses.set(target, this);
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;

    /** Music when a path through the bus reaches a master, else effect; unknown without a path. */
    const classify = (source: AudioNode): "music" | "effect" | "unknown" => {
      const seen = new Set<AudioNode>([source]);
      const queue: AudioNode[] = [source];
      let found: "music" | "effect" | "unknown" = "unknown";
      while (queue.length > 0) {
        const node = queue.shift() as AudioNode;
        for (const next of edges.get(node) ?? []) {
          if (masters.has(next)) {
            if (buses.get(next) === node) return "music";
            found = "effect";
          } else if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        }
      }
      return found;
    };

    const counted = new WeakSet<AudioNode>();
    const wrapStart = (proto: { start: (...args: unknown[]) => unknown }) => {
      const start = proto.start;
      proto.start = function (this: AudioNode, ...args: unknown[]) {
        if (!counted.has(this)) {
          counted.add(this);
          probe[classify(this)] += 1;
        }
        return start.apply(this, args);
      };
    };
    wrapStart(AudioScheduledSourceNode.prototype as unknown as { start: () => unknown });
    if (
      typeof AudioBufferSourceNode !== "undefined" &&
      Object.hasOwn(AudioBufferSourceNode.prototype, "start")
    ) {
      wrapStart(AudioBufferSourceNode.prototype as unknown as { start: () => unknown });
    }
  });
}

/**
 * The master's gain value and its context's state; null when Web Audio is
 * missing or no node has been connected to a destination yet.
 */
export async function readMaster(page: Page): Promise<MasterReading | null> {
  return page.evaluate(() => {
    const probe = (window as unknown as ProbeWindow).__audioProbe;
    const master = probe?.master;
    if (!master) return null;
    const gain = (master as GainNode).gain;
    if (!gain) return null;
    return { gain: gain.value, state: master.context.state };
  });
}

/**
 * Started music, effect and unclassified voices since the page loaded, with
 * the context's clock and state; null where Web Audio is missing or no master
 * exists yet. Compare differences between readings, not totals.
 */
export async function readVoices(page: Page): Promise<VoiceCounts | null> {
  return page.evaluate(() => {
    const probe = (window as unknown as ProbeWindow).__audioProbe;
    const master = probe?.master;
    if (!probe || !master) return null;
    return {
      music: probe.music,
      effect: probe.effect,
      unknown: probe.unknown,
      currentTime: master.context.currentTime,
      state: master.context.state,
    };
  });
}
