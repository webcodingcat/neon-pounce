// Game over screen (UI-SPEC.md "Views"): result of the game, "Again" and "Menu".
import { button, el, formatBest, label, overlay, testValue } from "./dom.ts";

export interface GameOverResult {
  score: number;
  best: number;
  newBest: boolean;
  level: number;
  singleColourRings: number;
  longestCombo: number;
}

function row(text: string, testId: string, value: string): HTMLParagraphElement {
  const p = el("p", "screen-row");
  const v = testValue(testId, "screen-number");
  v.textContent = value;
  p.append(label(`${text} `, "screen-label"), v);
  return p;
}

export function showGameOver(
  root: HTMLElement,
  r: GameOverResult,
  onAgain: () => void,
  onMenu: () => void,
): () => void {
  const { panel, remove } = overlay(root);

  const score = testValue("final-score", "screen-score");
  score.textContent = String(r.score);

  const best = row("Best", "best", formatBest(r.best));
  if (r.newBest) best.append(el("span", "screen-new-best", "New best!"));

  const buttons = el("div", "screen-buttons");
  buttons.append(button("Again", onAgain, true), button("Menu", onMenu));

  panel.append(
    el("h1", "screen-title", "Game over"),
    score,
    best,
    row("Level", "final-level", String(r.level)),
    row("Single-colour rings", "final-single-colour", String(r.singleColourRings)),
    row("Longest combo", "final-combo", String(r.longestCombo)),
    buttons,
  );
  return remove;
}
