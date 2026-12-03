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
