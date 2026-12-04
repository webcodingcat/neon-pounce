// Pause view (UI-SPEC.md "Views"): "Paused", "Resume", "How to play", "New game"; no mute button.
import { button, el, overlay } from "./dom.ts";

export interface PauseActions {
  onResume(): void;
  onHowToPlay(): void;
  onNewGame(): void;
}

export function showPause(root: HTMLElement, actions: PauseActions): () => void {
  const { panel, remove } = overlay(root);

  const buttons = el("div", "screen-buttons");
  buttons.append(
    button("Resume", () => actions.onResume(), true),
    button("How to play", () => actions.onHowToPlay()),
    button("New game", () => actions.onNewGame()),
  );

  panel.append(el("h1", "screen-title", "Paused"), buttons);
  return remove;
}
