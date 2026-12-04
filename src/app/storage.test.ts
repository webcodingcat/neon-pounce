import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type GameState, newGame, step, TUNING } from "../core/index.ts";
import { clearSave, loadSave, SAVE_KEY, saveGame } from "./storage.ts";

// In-memory stand-in for the browser's localStorage.
class MemoryStorage {
  private items = new Map<string, string>();
  get length(): number {
    return this.items.size;
  }
  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.items.set(key, String(value));
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
  clear(): void {
    this.items.clear();
  }
}

// Storage that is blocked: every call throws.
const THROWING_STORAGE = {
  get length(): number {
    throw new Error("storage blocked");
  },
  key(): never {
    throw new Error("storage blocked");
  },
  getItem(): never {
    throw new Error("storage blocked");
  },
  setItem(): never {
    throw new Error("storage blocked");
  },
  removeItem(): never {
    throw new Error("storage blocked");
  },
  clear(): never {
    throw new Error("storage blocked");
  },
};

let store: MemoryStorage;

beforeEach(() => {
  store = new MemoryStorage();
  vi.stubGlobal("localStorage", store);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// A running game after one placement and some time: a timer runs on the second piece.
function midGame(): GameState {
  let state: GameState = { ...newGame(42), spawnAgeMs: TUNING.graceMs };
  state = step(state, { type: "tap", ring: 0 }).state;
  state = step(state, { type: "tick", ms: 800 }).state;
  return state;
}

// A plain JSON copy of a valid save, to be damaged by a case.
function savedRecord(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(midGame())) as Record<string, unknown>;
}

function damaged(change: (save: Record<string, unknown>) => void): string {
  const save = savedRecord();
  change(save);
  return JSON.stringify(save);
}

describe("Storage", () => {
  it("SAVE_03", () => {
    const base = midGame();
    const rings = base.rings.map((ring) => [...ring]);
    const ring = rings.findIndex((slots) => slots.some((s) => s === null));
    const position = rings[ring]?.indexOf(null) ?? 0;
    (rings[ring] as GameState["rings"][number])[position] = { kind: "joker" };
    const withJoker: GameState = { ...base, rings };
    expect(withJoker.timerMs).not.toBeNull();

    const firstPiecePaused: GameState = { ...newGame(7), status: "paused" };
    expect(firstPiecePaused.timerMs).toBeNull();

    for (const state of [withJoker, firstPiecePaused]) {
      saveGame(state);
      expect(store.getItem(SAVE_KEY)).not.toBeNull();
      expect(loadSave()).toEqual(state);
    }
  });

  describe("SAVE_04_UnknownVersion", () => {
    const cases: { name: string; format: unknown }[] = [
      { name: "format 0", format: 0 },
      { name: "format 2", format: 2 },
      { name: "format missing", format: undefined },
    ];
    it.each(cases)("$name", ({ format }) => {
      const save = savedRecord();
      if (format === undefined) delete save.format;
      else save.format = format;
      store.setItem(SAVE_KEY, JSON.stringify(save));
      expect(loadSave()).toBeNull();
      expect(store.getItem(SAVE_KEY)).toBeNull();
    });
  });

  describe("SAVE_04_Damaged", () => {
    const rings = (save: Record<string, unknown>) => save.rings as unknown[][];
    const cases: { name: string; raw: () => string }[] = [
      { name: "not JSON", raw: () => '{"format":1,"rings":[' },
      { name: "JSON null", raw: () => "null" },
      {
        name: "a missing field",
        raw: () =>
          damaged((s) => {
            delete s.lives;
          }),
      },
      { name: "5 rings", raw: () => damaged((s) => void rings(s).pop()) },
      { name: "a ring of 7 slots", raw: () => damaged((s) => void rings(s)[0]?.push(null)) },
      {
        name: "a slot of unknown kind",
        raw: () =>
          damaged((s) => {
            (rings(s)[1] as unknown[])[0] = { kind: "bomb" };
          }),
      },
      {
        name: "a colour 6",
        raw: () =>
          damaged((s) => {
            (rings(s)[2] as unknown[])[0] = { kind: "segment", colour: 6 };
          }),
      },
      {
        name: "a piece position 6",
        raw: () =>
          damaged((s) => {
            s.current = { kind: "segment", position: 6, colour: 0 };
          }),
      },
      {
        name: "an rng with 3 numbers",
        raw: () =>
          damaged((s) => {
            s.rng = (s.rng as number[]).slice(0, 3);
          }),
      },
      {
        name: "an rng with a negative number",
        raw: () =>
          damaged((s) => {
            s.rng = [1, 2, -3, 4];
          }),
      },
      {
        name: "a bag entry 7",
        raw: () =>
          damaged((s) => {
            s.positionBag = [...(s.positionBag as number[]), 7];
          }),
      },
      {
        name: 'status "over"',
        raw: () =>
          damaged((s) => {
            s.status = "over";
          }),
      },
      {
        name: "timerMs a string",
        raw: () =>
          damaged((s) => {
            s.timerMs = "3000";
          }),
      },
    ];
    it.each(cases)("$name", ({ raw }) => {
      store.setItem(SAVE_KEY, raw());
      let result: GameState | null | undefined;
      expect(() => {
        result = loadSave();
      }).not.toThrow();
      expect(result).toBeNull();
      expect(store.getItem(SAVE_KEY)).toBeNull();
    });
  });

  it("SAVE_04_StorageUnavailable", () => {
    vi.stubGlobal("localStorage", THROWING_STORAGE);
    let result: GameState | null | undefined;
    expect(() => {
      result = loadSave();
    }).not.toThrow();
    expect(result).toBeNull();
    expect(() => saveGame(midGame())).not.toThrow();
    expect(() => clearSave()).not.toThrow();
  });
});
