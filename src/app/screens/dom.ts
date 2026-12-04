// Shared building blocks of the DOM screens (UI-SPEC.md "Building blocks").

/** Creates an element with a class and optional text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** A value read by the e2e tests: its text is the bare value. */
export function testValue(testId: string, className?: string): HTMLSpanElement {
  const node = el("span", className);
  node.dataset.testid = testId;
  return node;
}

/** A visible label next to a value, hidden from assistive technology. */
export function label(text: string, className: string): HTMLSpanElement {
  const node = el("span", className, text);
  node.setAttribute("aria-hidden", "true");
  return node;
}

/** The pill button of UI-SPEC.md. */
export function button(text: string, onClick: () => void, primary = false): HTMLButtonElement {
  const node = el("button", primary ? "btn btn-primary" : "btn", text);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

/** Best score as shown on screens: 0 shows a dash. */
export function formatBest(best: number): string {
  return best > 0 ? String(best) : "—";
}

/** Adds a full-screen overlay panel to `root`; returns the panel and its remover. */
export function overlay(
  root: HTMLElement,
  className?: string,
): { panel: HTMLDivElement; remove: () => void } {
  const shell = el("div", className ? `overlay ${className}` : "overlay");
  const panel = el("div", "overlay-panel");
  shell.append(panel);
  root.append(shell);
  return { panel, remove: () => shell.remove() };
}

/** The mute icon button of UI-SPEC.md, shared by start screen and HUD. */
export interface MuteButton {
  node: HTMLButtonElement;
  set(muted: boolean): void;
}

const SPEAKER =
  '<path d="M4 9h4l5-4v14l-5-4H4z"/>' +
  '<path class="icon-sound" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>';
const CROSS = '<path class="icon-cross" d="M16 9l6 6M22 9l-6 6"/>';

/** `<button aria-label="Mute" aria-pressed>`: a speaker icon, crossed out while muted. */
export function muteButton(muted: boolean, onToggle: () => void): MuteButton {
  const node = el("button", "icon-btn");
  node.type = "button";
  node.setAttribute("aria-label", "Mute");
  node.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SPEAKER}${CROSS}</svg>`;
  node.addEventListener("click", onToggle);
  const set = (value: boolean): void => {
    node.setAttribute("aria-pressed", String(value));
  };
  set(muted);
  return { node, set };
}

/** `<button aria-label="Pause">`: two vertical bars as a line icon. */
export function pauseButton(onPause: () => void): HTMLButtonElement {
  const node = el("button", "icon-btn");
  node.type = "button";
  node.setAttribute("aria-label", "Pause");
  node.innerHTML =
    '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6v12M15 6v12"/></svg>';
  node.addEventListener("click", onPause);
  return node;
}

/** A settings switch: its row and a setter that changes the shown state only. */
export interface Toggle {
  node: HTMLButtonElement;
  set(on: boolean): void;
}

/** UI-SPEC "Switch": a 48 px row, label left, `<button role="switch" aria-checked>` named by `label`. */
export function toggle(text: string, on: boolean, onChange: (on: boolean) => void): Toggle {
  const node = el("button", "switch");
  node.type = "button";
  node.setAttribute("role", "switch");
  node.append(el("span", "switch-label", text), el("span", "switch-pill"));
  const set = (value: boolean): void => {
    node.setAttribute("aria-checked", String(value));
  };
  node.addEventListener("click", () => {
    const next = node.getAttribute("aria-checked") !== "true";
    set(next);
    onChange(next);
  });
  set(on);
  return { node, set };
}
