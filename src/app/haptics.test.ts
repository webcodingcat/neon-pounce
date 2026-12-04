import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameEvent } from "../core/index.ts";
import { createHaptics } from "./haptics.ts";

const MISTAP: GameEvent = { type: "mistap", ring: 0, penaltyMs: 1000 };
const CLEARED: GameEvent = {
  type: "ringCleared",
  ring: 1,
  singleColour: false,
  byCleaner: false,
  combo: 1,
  points: 60,
};
const SINGLE_COLOUR: GameEvent = { ...CLEARED, singleColour: true, points: 180 };
const LIFE_LOST: GameEvent = { type: "lifeLost", livesLeft: 2 };
const LAST_LIFE_LOST: GameEvent = { type: "lifeLost", livesLeft: 0 };
const PLACED: GameEvent = { type: "placed", ring: 1, position: 3, points: 10 };
const DISCARDED: GameEvent = { type: "discarded" };
const LEVEL_UP: GameEvent = { type: "levelUp", level: 2 };

// Installs a navigator with a recording vibrate and returns the mock.
function fakeVibrate(): ReturnType<typeof vi.fn> {
  const vibrate = vi.fn(() => true);
  vi.stubGlobal("navigator", { vibrate });
  return vibrate;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Haptics", () => {
  describe("AV_14_Patterns", () => {
    const cases: { name: string; event: GameEvent; pattern: number[] | null }[] = [
      { name: "mistap", event: MISTAP, pattern: [40] },
      { name: "ringCleared", event: CLEARED, pattern: [25] },
      { name: "single-colour ringCleared", event: SINGLE_COLOUR, pattern: [25, 50, 25] },
      { name: "lifeLost", event: LIFE_LOST, pattern: [150] },
      { name: "lifeLost with no lives left", event: LAST_LIFE_LOST, pattern: [150] },
      { name: "placed", event: PLACED, pattern: null },
      { name: "discarded", event: DISCARDED, pattern: null },
      { name: "levelUp", event: LEVEL_UP, pattern: null },
    ];
    it.each(cases)("$name", ({ event, pattern }) => {
      const vibrate = fakeVibrate();
      const haptics = createHaptics(true);
      haptics.play([event]);
      if (pattern === null) {
        expect(vibrate).not.toHaveBeenCalled();
      } else {
        expect(vibrate).toHaveBeenCalledTimes(1);
        expect(vibrate.mock.calls[0]?.[0]).toEqual(pattern);
      }
    });
  });

  it("AV_14_OneVibration", () => {
    const vibrate = fakeVibrate();
    const haptics = createHaptics(true);

    haptics.play([MISTAP, LIFE_LOST]);
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate.mock.calls[0]?.[0]).toEqual([150]);

    vibrate.mockClear();
    haptics.play([PLACED, SINGLE_COLOUR]);
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate.mock.calls[0]?.[0]).toEqual([25, 50, 25]);
  });

  it("AV_14_Switch", () => {
    const vibrate = fakeVibrate();
    const haptics = createHaptics(false);

    haptics.play([MISTAP]);
    expect(vibrate).not.toHaveBeenCalled();

    haptics.setEnabled(true);
    haptics.play([MISTAP]);
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate.mock.calls[0]?.[0]).toEqual([40]);

    vibrate.mockClear();
    haptics.setEnabled(false);
    haptics.play([MISTAP]);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("AV_14_Unsupported", () => {
    vi.stubGlobal("navigator", {});
    const without = createHaptics(true);
    expect(without.supported).toBe(false);
    expect(() => without.play([MISTAP, LIFE_LOST])).not.toThrow();

    const vibrate = fakeVibrate();
    const withVibrate = createHaptics(true);
    expect(withVibrate.supported).toBe(true);
    withVibrate.play([MISTAP]);
    expect(vibrate).toHaveBeenCalledTimes(1);

    const throwing = vi.fn(() => {
      throw new Error("vibration blocked");
    });
    vi.stubGlobal("navigator", { vibrate: throwing });
    const blocked = createHaptics(true);
    expect(() => blocked.play([LIFE_LOST])).not.toThrow();
    expect(throwing).toHaveBeenCalledTimes(1);
  });
});
