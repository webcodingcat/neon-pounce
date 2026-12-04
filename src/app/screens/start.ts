// Start screen (UI-SPEC.md "Views"): title, slogan, best score, "Play", "How to play", "Settings", mute button.
import { button, el, formatBest, label, type MuteButton, overlay, testValue } from "./dom.ts";

export function showStart(
  root: HTMLElement,
  best: number,
  onPlay: () => void,
  mute: MuteButton,
  onHowToPlay: () => void,
  onSettings: () => void,
): () => void {
  const { panel, remove } = overlay(root, "overlay-start");

  const bestRow = el("p", "screen-row");
  const bestValue = testValue("best", "screen-number");
  bestValue.textContent = formatBest(best);
  bestRow.append(label("Best ", "screen-label"), bestValue);

  panel.append(
    el("h1", "screen-title", "Neon Pounce"),
    el("p", "screen-slogan", "Think fast!"),
    bestRow,
    button("Play", onPlay, true),
    button("How to play", onHowToPlay),
    button("Settings", onSettings),
    mute.node,
  );
  return remove;
}
