import { describe, expect, it } from "vitest";
import { layersFor, type MusicLayer, tempoFor } from "./music.ts";

// Layers by level (SPEC.md "Sound"): bass jumping between root and octave in sixteenths ("bassOctaves") from 4,
// second, higher arpeggio from 7, main arpeggio in sixteenths ("fastArp") from 10;
// a layer once added stays at every higher level.
function expectedLayers(level: number): MusicLayer[] {
  const layers: MusicLayer[] = [];
  if (level >= 4) layers.push("bassOctaves");
  if (level >= 7) layers.push("arp2");
  if (level >= 10) layers.push("fastArp");
  return layers;
}

const cases = Array.from({ length: 14 }, (_, i) => {
  const level = i + 1;
  return { name: `level ${level}`, level, layers: expectedLayers(level) };
});

describe("Music", () => {
  describe("AV_08", () => {
    it.each(cases)("$name", ({ level, layers }) => {
      const tempo = tempoFor(level);
      if (level === 1) expect(tempo).toBe(120);
      else if (level >= 12) expect(tempo).toBe(140);
      else {
        expect(tempo).toBeGreaterThan(tempoFor(level - 1));
        expect(tempo).toBeLessThan(140);
      }
      expect([...layersFor(level)]).toEqual(layers);
    });
  });
});
