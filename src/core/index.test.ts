import { describe, expect, it } from "vitest";
import { GAME_NAME } from "./index.ts";

describe("scaffold", () => {
  it("loads the core module", () => {
    expect(GAME_NAME).toBe("Neon Pounce");
  });
});
