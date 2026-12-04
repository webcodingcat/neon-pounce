// "How to play" (UI-SPEC.md "Views"): eight short pages, each a picture in the game look
// above at most three lines; page dots, "Back" and "Next" ("Done" on the last page).
// Every number in the text comes from the tuning file (DOC-04).
import { TUNING, type Tuning } from "../../core/index.ts";
import type { PaletteId } from "../render/palettes.ts";
import { drawHowToPicture } from "../render/pictures.ts";
import { button, el, overlay } from "./dom.ts";

export const POSITION_SENTENCE = "Each piece keeps its spot — you only choose the ring.";

export type HowToTopic =
  | "position"
  | "place"
  | "mistap"
  | "discard"
  | "clear"
  | "joker"
  | "cleaner"
  | "levels";

export interface HowToPage {
  topic: HowToTopic;
  /** One to three lines; page 1 opens with the position sentence. */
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

/** Pure: the pages of the view in topic order, built from `tuning`; no DOM access. */
export function howToPlayPages(tuning: Tuning = TUNING): HowToPage[] {
  const first = tuning.levels[0]?.timerMs ?? 0;
  const last = tuning.levels[tuning.levels.length - 1]?.timerMs ?? 0;
  return [
    {
      topic: "position",
      lines: [POSITION_SENTENCE, "The wedge in the centre points to its spot in every ring."],
    },
    {
      topic: "place",
      lines: ["Tap a ring to place the piece there.", "It flies into the spot it points to."],
    },
    {
      topic: "mistap",
      lines: [
        `A tap on a full spot costs ${series(tuning.mistapPenaltiesMs.map(seconds))} of the timer.`,
        `The timer runs from ${seconds(first)} down to ${seconds(last)}.`,
        `When it runs out, the piece is lost and one of your ${tuning.lives} lives.`,
      ],
    },
    {
      topic: "discard",
      lines: [
        "Swipe to throw the piece away.",
        `You have ${tuning.discardsStart} discards at the start, at most ${tuning.discardsMax}.`,
        "With none left, a swipe costs a life.",
      ],
    },
    {
      topic: "clear",
      lines: [
        "A full ring clears and scores.",
        `A ring of one colour scores ×${tuning.singleColourFactor} and gives a discard back.`,
        `Clear rings in a row for a combo of up to ×${tuning.comboMax}.`,
      ],
    },
    {
      topic: "joker",
      lines: [
        `Joker and cleaner appear from placement ${tuning.bonusFromPlacement}.`,
        "The joker star lands in any ring: the first free spot clockwise from 1 o'clock.",
        "It counts as any colour.",
      ],
    },
    {
      topic: "cleaner",
      lines: [
        "The cleaner empties the ring you tap.",
        "It scores the ring like a cleared ring and raises the combo.",
      ],
    },
    {
      topic: "levels",
      lines: [
        "A spot full in every ring is a blockade: swipe the piece away.",
        "The more you place, the higher the level: less time, more colours, more points.",
      ],
    },
  ];
}

/**
 * Overlay: one page at a time, always opening on page 1. "Back" goes to the previous
 * page and closes from page 1; "Next" turns the page and reads "Done" on the last one,
 * which closes. A horizontal swipe also turns the page.
 */
export function showHowToPlay(
  root: HTMLElement,
  onBack: () => void,
  palette: PaletteId,
  reduced = false,
): () => void {
  const pages = howToPlayPages();
  const { panel, remove } = overlay(root);
  const holder = el("div", "howto-holder");
  const dots = el("div", "howto-dots");
  dots.setAttribute("aria-hidden", "true");
  const dotNodes = pages.map(() => dots.appendChild(el("span", "howto-dot")));
  let index = 0;

  function render(): void {
    const page = pages[index];
    if (!page) return;
    const node = el("div", "howto-page");
    node.dataset.testid = "howto-page";
    node.dataset.topic = page.topic;
    const picture = el("canvas", "howto-picture");
    picture.setAttribute("aria-hidden", "true");
    drawHowToPicture(picture, page.topic, palette, reduced);
    node.append(picture);
    for (const [i, line] of page.lines.entries()) {
      if (index === 0 && i === 0) {
        const lead = el("p", "howto-sentence", line);
        lead.dataset.testid = "position-sentence";
        node.append(lead);
      } else {
        node.append(el("p", "howto-line", line));
      }
    }
    holder.replaceChildren(node);
    dotNodes.forEach((dot, i) => {
      dot.classList.toggle("howto-dot-on", i === index);
    });
    next.textContent = index === pages.length - 1 ? "Done" : "Next";
  }

  /** Turns by one page; past either end the view closes. */
  function turn(by: -1 | 1): void {
    const to = index + by;
    if (to < 0 || to >= pages.length) {
      onBack();
      return;
    }
    index = to;
    render();
  }

  const back = button("Back", () => turn(-1));
  const next = button("Next", () => turn(1), true);

  // A horizontal swipe turns the page; it never closes the view.
  let downX = 0;
  let downY = 0;
  holder.addEventListener("pointerdown", (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });
  holder.addEventListener("pointerup", (e) => {
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (Math.abs(dx) < TUNING.swipeMinPx || Math.abs(dx) <= Math.abs(dy)) return;
    const to = index + (dx < 0 ? 1 : -1);
    if (to < 0 || to >= pages.length) return;
    index = to;
    render();
  });

  const buttons = el("div", "screen-buttons howto-buttons");
  buttons.append(back, next);
  panel.append(holder, dots, buttons);
  render();
  return remove;
}
