// Start screen (UI-SPEC.md "Views"): title, slogan, best score, "Play".
import { button, el, formatBest, label, overlay, testValue } from "./dom.ts";

export function showStart(root: HTMLElement, best: number, onPlay: () => void): () => void {
  const { panel, remove } = overlay(root);
  panel.parentElement?.classList.add("overlay-start");

  const bestRow = el("p", "screen-row");
  const bestValue = testValue("best", "screen-number");
  bestValue.textContent = formatBest(best);
  bestRow.append(label("Best ", "screen-label"), bestValue);

  panel.append(
    el("h1", "screen-title", "Neon Pounce"),
    el("p", "screen-slogan", "Think fast!"),
    bestRow,
    button("Play", onPlay, true),
  );
  return remove;
}
