// HUD row above the board (UI-SPEC.md "Building blocks"): score, combo, level, lives, discards, pause, mute.
import { type GameState, TUNING } from "../../core/index.ts";
import { el, label, type MuteButton, pauseButton, testValue } from "./dom.ts";

export interface Hud {
  update(state: GameState): void;
}

function icons(count: number, className: string): HTMLSpanElement[] {
  return Array.from({ length: count }, () => label("", className));
}

export function mountHud(root: HTMLElement, mute: MuteButton, onPause: () => void): Hud {
  root.replaceChildren();

  const left = el("div", "hud-left");
  const score = testValue("score", "hud-number");
  const comboRow = el("div", "hud-combo");
  const combo = testValue("combo");
  comboRow.append(label("×", "hud-combo-sign"), combo);
  left.append(score);

  const centre = el("div", "hud-centre");
  const level = testValue("level", "hud-number");
  centre.append(label("LV ", "hud-label"), level);

  const right = el("div", "hud-right");
  const counters = el("div", "hud-counters");
  const lives = testValue("lives", "visually-hidden");
  const hearts = icons(TUNING.lives, "heart");
  const livesBox = el("div", "hud-icons");
  livesBox.append(lives, ...hearts);
  const discards = testValue("discards", "visually-hidden");
  const slots = icons(TUNING.discardsMax, "discard-slot");
  const discardsBox = el("div", "hud-icons");
  discardsBox.append(discards, ...slots);
  counters.append(livesBox, discardsBox);
  right.append(counters, pauseButton(onPause), mute.node);

  root.append(left, centre, right);

  return {
    update(state: GameState): void {
      score.textContent = String(state.score);
      level.textContent = String(state.level);
      lives.textContent = String(state.lives);
      discards.textContent = String(state.discards);
      hearts.forEach((h, i) => {
        h.classList.toggle("off", i >= state.lives);
      });
      slots.forEach((s, i) => {
        s.classList.toggle("off", i >= state.discards);
      });
      if (state.combo >= 2) {
        combo.textContent = String(state.combo);
        if (!comboRow.isConnected) left.append(comboRow);
      } else {
        comboRow.remove();
      }
    },
  };
}
