// The three segment palettes of UI-SPEC.md "Colours", indexed by the core's `Colour`.

export type PaletteId = "arcade" | "candy" | "signal";

/** Order of the palettes in the "Colours" view. */
export const PALETTE_IDS: readonly PaletteId[] = ["arcade", "candy", "signal"];

export const PALETTE_NAMES: Record<PaletteId, string> = {
  arcade: "Arcade",
  candy: "Candy",
  signal: "Signal",
};

export const PALETTES: Record<PaletteId, readonly string[]> = {
  arcade: ["#2f7bff", "#ff2fb4", "#ffe600", "#00d26a", "#ff7a00", "#a259ff"],
  candy: ["#00e5ff", "#ff3df2", "#ffd400", "#1fbf4f", "#ff6a00", "#6b4dff"],
  signal: ["#22e6ff", "#ff3df2", "#ffe23d", "#3d5bff", "#ff8a1f", "#ff9ecf"],
};

export const DEFAULT_PALETTE: PaletteId = "arcade";

export function isPaletteId(value: unknown): value is PaletteId {
  return typeof value === "string" && (PALETTE_IDS as readonly string[]).includes(value);
}
