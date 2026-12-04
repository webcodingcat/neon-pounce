import { describe, expect, it } from "vitest";
import { switchLabels } from "./settings.ts";

describe("Settings", () => {
  it("AV_14_Hidden", () => {
    const withVibration = switchLabels(true);
    expect(withVibration.at(-1)).toBe("Vibration");

    const without = switchLabels(false);
    expect(without).toEqual(expect.arrayContaining(["Music", "Sound effects", "Reduced effects"]));
    expect(without).not.toContain("Vibration");
  });
});
