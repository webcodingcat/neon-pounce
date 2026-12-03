// Test-side probe of the app's master gain (E9). Installed with
// `page.addInitScript` before the app loads: it wraps
// `AudioNode.prototype.connect` and records the node connected to an
// `AudioDestinationNode` as the master. The product gets no hook.
import type { Page } from "@playwright/test";

export interface MasterReading {
  gain: number;
  state: string;
}

interface ProbeWindow {
  __audioProbe?: { master: AudioNode | null };
}

/** Installs the probe; call before `Game.open`. Tolerates missing Web Audio. */
export async function installAudioProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as ProbeWindow;
    if (typeof AudioNode === "undefined" || typeof AudioDestinationNode === "undefined") return;
    const probe: { master: AudioNode | null } = { master: null };
    w.__audioProbe = probe;
    const original = AudioNode.prototype.connect as (...args: unknown[]) => unknown;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) probe.master = this;
      return original.apply(this, args);
    } as typeof AudioNode.prototype.connect;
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
