// "How to play" (UI-SPEC.md "Views"): the position sentence, eight short lines, "Back".
// Every number in the text comes from the tuning file (DOC-04).
import { TUNING, type Tuning } from "../../core/index.ts";
import { button, el, overlay } from "./dom.ts";

export const POSITION_SENTENCE = "Each piece keeps its spot — you only choose the ring.";

export interface HowToPlayText {
  sentence: string;
  /** At most eight lines. */
  lines: string[];
}

/** Milliseconds as seconds, e.g. 5500 -> "5.5 s". */
function seconds(ms: number): string {
  return `${ms / 1000} s`;
}

/** "a, b, c, then d". */
function series(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")}, then ${items[items.length - 1]}`;
}

/** Pure: the text of the view, built from `tuning`; no DOM access. */
export function howToPlayText(tuning: Tuning = TUNING): HowToPlayText {
  const first = tuning.levels[0]?.timerMs ?? 0;
  const last = tuning.levels[tuning.levels.length - 1]?.timerMs ?? 0;
  return {
    sentence: POSITION_SENTENCE,
    lines: [
      "Tap a ring to place the piece there.",
      `Swipe to throw the piece away: ${tuning.discardsStart} discards at the start, at most ${tuning.discardsMax}.`,
      `A tap on a full slot costs ${series(tuning.mistapPenaltiesMs.map(seconds))}.`,
      `The timer runs from ${seconds(first)} down to ${seconds(last)}; you have ${tuning.lives} lives.`,
      `A ring of one colour scores ×${tuning.singleColourFactor} and gives a discard back.`,
      `Clear rings in a row for a combo of up to ×${tuning.comboMax}.`,
      `Joker and cleaner appear from placement ${tuning.bonusFromPlacement}.`,
      "A spot that is full in every ring has no special rule: swipe the piece away.",
    ],
  };
}

/** Overlay: the sentence first in large type, the lines, button "Back". */
export function showHowToPlay(root: HTMLElement, onBack: () => void): () => void {
  const { sentence, lines } = howToPlayText();
  const { panel, remove } = overlay(root);

  const lead = el("p", "howto-sentence", sentence);
  lead.dataset.testid = "position-sentence";

  const list = el("ul", "howto-lines");
  for (const line of lines) list.append(el("li", undefined, line));

  const buttons = el("div", "screen-buttons");
  buttons.append(button("Back", onBack, true));

  panel.append(lead, list, buttons);
  return remove;
}
