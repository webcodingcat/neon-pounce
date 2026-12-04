// Pause view (UI-SPEC.md "Views"): "Paused", "Resume", "How to play", "Settings", "New game", "Menu"; no mute button.
import { button, el, overlay } from "./dom.ts";

export interface PauseActions {
  onResume(): void;
  onHowToPlay(): void;
  onSettings(): void;
  onNewGame(): void;
  /** Discards the game and shows the start screen. */
  onMenu(): void;
}

export function showPause(root: HTMLElement, actions: PauseActions): () => void {
  const { panel, remove } = overlay(root);

  const buttons = el("div", "screen-buttons");
  buttons.append(
    button("Resume", () => actions.onResume(), true),
    button("How to play", () => actions.onHowToPlay()),
    button("Settings", () => actions.onSettings()),
    button("New game", () => actions.onNewGame()),
    button("Menu", () => actions.onMenu()),
  );

  panel.append(el("h1", "screen-title", "Paused"), buttons);
  return remove;
}
