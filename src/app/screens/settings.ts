// "Settings" (UI-SPEC.md "Views"): under the heading "Colours" one button per palette with
// its name below a small board preview, the chosen one pressed; the switches "Music",
// "Sound effects", "Reduced effects" and (where the device can vibrate) "Vibration"; every
// change keeps the view open; button "Back".
import type { Position, RingIndex } from "../../core/index.ts";
import { BOARD_MARGIN_PX, computeLayout, ringCentre, slotAngle } from "../layout.ts";
import { PALETTE_IDS, PALETTE_NAMES, type PaletteId } from "../render/palettes.ts";
import { BACKGROUND, buildSprites, drawSprite } from "../render/sprites.ts";
import type { Settings } from "../storage.ts";
import { button, el, overlay, toggle } from "./dom.ts";

/** Side of a preview in CSS px. */
const PREVIEW_PX = 72;
const MAX_DPR = 2;

/** Draws six rings, ring i filled with palette colour i, synchronously. */
function drawPreview(canvas: HTMLCanvasElement, palette: PaletteId, glow: boolean): void {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  canvas.width = Math.round(PREVIEW_PX * dpr);
  canvas.height = Math.round(PREVIEW_PX * dpr);
  canvas.style.width = `${PREVIEW_PX}px`;
  canvas.style.height = `${PREVIEW_PX}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const l = { ...computeLayout(PREVIEW_PX, PREVIEW_PX + BOARD_MARGIN_PX), cy: PREVIEW_PX / 2 };
  const s = buildSprites(l, dpr, palette, glow);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, PREVIEW_PX, PREVIEW_PX);
  ctx.globalCompositeOperation = "lighter";
  for (let ring = 0; ring < 6; ring++) {
    const sprite = s.slot[ring];
    if (!sprite) continue;
    const c = ringCentre(l, ring as RingIndex);
    for (let p = 0; p < 6; p++) drawSprite(ctx, sprite, dpr, c.x, c.y, slotAngle(p as Position));
  }
}

export interface SettingsActions {
  onPalette(id: PaletteId): void;
  onMusic(on: boolean): void;
  onEffects(on: boolean): void;
  onReducedEffects(on: boolean): void;
  onVibration(on: boolean): void;
  onBack(): void;
}

/** Labels of the switches in view order; "Vibration" only when `canVibrate`. */
export function switchLabels(canVibrate: boolean): string[] {
  const labels = ["Music", "Sound effects", "Reduced effects"];
  if (canVibrate) labels.push("Vibration");
  return labels;
}

/**
 * Overlay "Settings"; it stays open after a change. `settings.reducedEffects` null shows
 * as off; "Vibration" shows only when `canVibrate`.
 */
export function showSettings(
  root: HTMLElement,
  settings: Settings,
  actions: SettingsActions,
  canVibrate = false,
): () => void {
  const { panel, remove } = overlay(root, "overlay-scroll");
  const list = el("div", "palette-list");
  const buttons = new Map<PaletteId, HTMLButtonElement>();
  const previews = new Map<PaletteId, HTMLCanvasElement>();
  const drawPreviews = (reduced: boolean): void => {
    for (const [id, canvas] of previews) drawPreview(canvas, id, !reduced);
  };
  const press = (chosen: PaletteId): void => {
    for (const [id, node] of buttons) node.setAttribute("aria-pressed", String(id === chosen));
  };

  for (const id of PALETTE_IDS) {
    const node = el("button", "palette-btn");
    node.type = "button";
    const preview = el("canvas", "palette-preview");
    preview.setAttribute("aria-hidden", "true");
    previews.set(id, preview);
    node.append(preview, el("span", "palette-name", PALETTE_NAMES[id]));
    node.addEventListener("click", () => {
      press(id);
      actions.onPalette(id);
    });
    buttons.set(id, node);
    list.append(node);
  }
  press(settings.palette);
  drawPreviews(settings.reducedEffects === true);

  const toggles: Record<string, HTMLElement> = {
    Music: toggle("Music", settings.music, (on) => actions.onMusic(on)),
    "Sound effects": toggle("Sound effects", settings.effects, (on) => actions.onEffects(on)),
    "Reduced effects": toggle("Reduced effects", settings.reducedEffects === true, (on) => {
      drawPreviews(on);
      actions.onReducedEffects(on);
    }),
    Vibration: toggle("Vibration", settings.vibration, (on) => actions.onVibration(on)),
  };
  const switches = el("div", "switch-list");
  for (const label of switchLabels(canVibrate)) {
    const node = toggles[label];
    if (node) switches.append(node);
  }

  const buttonsRow = el("div", "screen-buttons");
  buttonsRow.append(button("Back", () => actions.onBack(), true));
  panel.append(
    el("h1", "screen-title", "Settings"),
    el("h2", "screen-heading", "Colours"),
    list,
    switches,
    buttonsRow,
  );
  return remove;
}
