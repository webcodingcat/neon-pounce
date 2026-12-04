import { expect, type Page, test } from "@playwright/test";
import { ringCentre, slotAngle } from "../src/app/layout.ts";
import { PALETTES } from "../src/app/render/palettes.ts";
import type { GameEvent } from "../src/core/index.ts";
import { FRAME_MS, fittingRing, Game, plan } from "./harness.ts";
import {
  boardRgbAt,
  boardRow,
  boardSnapshot,
  centreSideDeviation,
  changedPixels,
  expectedRgb,
  rgbClose,
} from "./pixels.ts";

const SETTINGS_KEY = "neon-pounce:settings";
/** Fake time without input before the glow or a settled board is read (E11, E16). */
const SETTLE_MS = 300;
/** E16: glow beside the centre wedge deviates by at least this much, no glow by at most NO_GLOW. */
const GLOW = 30;
const NO_GLOW = 8;

function reducedSwitch(page: Page) {
  return page.getByRole("switch", { name: "Reduced effects", exact: true });
}

async function openSettings(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
}

async function back(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Back", exact: true }).click();
}

/** The stored `reducedEffects` field; undefined when nothing or no such field is stored. */
async function storedReduced(page: Page): Promise<unknown> {
  const raw = await page.evaluate((key) => localStorage.getItem(key), SETTINGS_KEY);
  if (raw === null) return undefined;
  return (JSON.parse(raw) as Record<string, unknown>).reducedEffects;
}

/** Runs frames for at least `ms` of fake time. */
async function advance(game: Game, ms: number): Promise<void> {
  for (let t = 0; t < ms; t += FRAME_MS) await game.frame();
}

async function settle(game: Game): Promise<void> {
  await advance(game, SETTLE_MS);
}

/** Pauses, sets "Reduced effects" to `on` in Settings, goes back and resumes. */
async function setReducedFromPause(game: Game, on: boolean): Promise<void> {
  const page = game.page;
  await game.pause();
  await openSettings(page);
  const sw = reducedSwitch(page);
  await expect(sw).toBeVisible();
  if ((await sw.getAttribute("aria-checked")) !== String(on)) await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", String(on));
  await back(page);
  await expect(game.pausedHeading()).toBeVisible();
  await game.resume();
}

/** E16 glow sample beside the wedge of the current (segment) piece in the centre. */
async function centreGlow(game: Game): Promise<number> {
  const piece = game.state.current;
  if (piece.kind !== "segment") throw new Error(`current piece is a ${piece.kind}`);
  return centreSideDeviation(game.page, game.boardLayout(), piece.position);
}

/**
 * Placement flight: points along the path from the board centre to the tapped
 * ring's centre, shifted by 0.55 × `ringRadius` along the slot angle (E16),
 * that show the placed piece's colour in the frame after the tap but not on
 * the settled board.
 */
async function flightPoints(game: Game): Promise<number> {
  for (let i = 0; i < 3 && game.state.current.kind !== "segment"; i++) {
    await game.swipe();
  }
  await settle(game);
  const piece = game.state.current;
  if (piece.kind !== "segment") throw new Error(`current piece is a ${piece.kind}`);
  const hex = PALETTES.arcade[piece.colour];
  if (!hex) throw new Error(`no colour ${piece.colour} in arcade`);
  const colour = expectedRgb(hex);

  const ring = fittingRing(game.state);
  const events = await game.tap(ring);
  expect(events.some((e) => e.type === "placed")).toBe(true);
  expect(events.some((e) => e.type === "ringCleared")).toBe(false);

  const l = game.boardLayout();
  const to = ringCentre(l, ring);
  const angle = slotAngle(piece.position);
  const shift = 0.55 * l.ringRadius;
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const p = {
      x: l.cx + t * (to.x - l.cx) + shift * Math.sin(angle),
      y: l.cy + t * (to.y - l.cy) - shift * Math.cos(angle),
    };
    // Outside the centre disc and its timer arc.
    if (Math.hypot(p.x - l.cx, p.y - l.cy) > 1.3 * l.centreRadius) points.push(p);
  }

  await game.frame();
  const flying = await boardRgbAt(game.page, points);
  await settle(game);
  const settled = await boardRgbAt(game.page, points);
  return flying.filter((rgb, i) => {
    const after = settled[i];
    return rgbClose(rgb, colour) && !(after && rgbClose(after, colour));
  }).length;
}

/** Board shake: changed pixels of the left half of a row just above ring 4's centre in the frame of a lost life (E16; the timer arc stays out of it). */
async function shakePixels(game: Game): Promise<number> {
  while (game.state.discards > 0) await game.swipe();
  await settle(game);
  const events = await game.swipe();
  expect(events.some((e) => e.type === "lifeLost")).toBe(true);
  expect(game.state.status).toBe("playing");

  const l = game.boardLayout();
  const y = ringCentre(l, 4).y - 0.3 * l.ringRadius;
  const shaken = await boardRow(game.page, l, y);
  await settle(game);
  const settled = await boardRow(game.page, l, y);
  return changedPixels(shaken, settled);
}

/** Score pop-up: changed pixels of an 80×30 CSS px box above the cleared ring 500 ms after the clear (E16). */
async function popUpPixels(game: Game): Promise<number> {
  const moves = plan(game.state, (n) => n.clearRun >= 1, { swipes: false });
  const last = moves.at(-1);
  if (last?.type !== "tap") throw new Error("plan does not end in a tap");
  await game.run(moves.slice(0, -1));
  await settle(game);
  const events = await game.tap(last.ring);
  const cleared = events.find(
    (e): e is Extract<GameEvent, { type: "ringCleared" }> => e.type === "ringCleared",
  );
  if (!cleared) throw new Error("the last move cleared no ring");
  expect(cleared.points).toBeGreaterThan(0);

  const c = ringCentre(game.boardLayout(), cleared.ring);
  // The text rises by 40 CSS px over 700 ms; the box covers 15 to 45 px above the centre.
  const box = { x: c.x - 40, y: c.y - 45, width: 80, height: 30 };
  await advance(game, 500);
  const shown = await boardSnapshot(game.page, box);
  await advance(game, 600);
  const settled = await boardSnapshot(game.page, box);
  return changedPixels(shown, settled);
}

interface AnimationCase {
  name: string;
  measure(game: Game): Promise<number>;
  /** Least count with reduced effects off; with them on the count is 0. */
  seen: number;
}

const ANIMATIONS: AnimationCase[] = [
  { name: "flight", measure: flightPoints, seen: 3 },
  { name: "shake", measure: shakePixels, seen: 50 },
  { name: "popup", measure: popUpPixels, seen: 501 },
];

test.describe("Effects", () => {
  test.describe(() => {
    test.use({ reducedMotion: "reduce" });

    test("AV_06_FollowsDevice @webkit", async ({ page }, testInfo) => {
      const game = await Game.open(page, testInfo);

      await openSettings(page);
      await expect(reducedSwitch(page)).toBeVisible();
      await expect(reducedSwitch(page)).toHaveAttribute("aria-checked", "true");
      await back(page);
      expect(await storedReduced(page)).toBeUndefined();

      await game.play();
      await settle(game);
      expect(await centreGlow(game), "glow following the device").toBeLessThanOrEqual(NO_GLOW);
      expect(await storedReduced(page)).toBeUndefined();

      await setReducedFromPause(game, false);
      await expect.poll(() => storedReduced(page), { timeout: 2_000 }).toBe(false);

      await game.reload();
      await openSettings(page);
      await expect(reducedSwitch(page)).toBeVisible();
      await expect(reducedSwitch(page)).toHaveAttribute("aria-checked", "false");
      await back(page);
      await expect(game.pausedHeading()).toBeVisible();
      await game.resume();
      await settle(game);
      expect(await centreGlow(game), "glow after the reload").toBeGreaterThanOrEqual(GLOW);
    });
  });

  test("AV_06_Glow @webkit", async ({ page }, testInfo) => {
    const game = await Game.open(page, testInfo);
    await game.play();
    await settle(game);
    expect(await centreGlow(game), "glow").toBeGreaterThanOrEqual(GLOW);

    await setReducedFromPause(game, true);
    await settle(game);
    expect(await centreGlow(game), "reduced effects").toBeLessThanOrEqual(NO_GLOW);
  });

  test.describe("AV_06_Animations", () => {
    for (const c of ANIMATIONS) {
      test(c.name, async ({ page }, testInfo) => {
        const game = await Game.open(page, testInfo);
        await game.play();

        expect(await c.measure(game), `${c.name} with effects`).toBeGreaterThanOrEqual(c.seen);

        await setReducedFromPause(game, true);
        expect(await c.measure(game), `${c.name} with reduced effects`).toBe(0);
      });
    }
  });
});
