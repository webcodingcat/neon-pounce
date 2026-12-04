// Pointer Events on the board canvas -> core inputs. Mouse and touch share this code;
// there is deliberately no pointerType filter.
import type { Input, RingIndex } from "../core/index.ts";
import { classifyGesture } from "./gesture.ts";
import { type Layout, type Point, ringAt } from "./layout.ts";

/** Pointer movement from down to up in CSS px; gives a discard its direction. */
export interface Swipe {
  dx: number;
  dy: number;
}

export function attachInput(
  canvas: HTMLCanvasElement,
  getLayout: () => Layout | null,
  onInput: (input: Input, swipe?: Swipe) => void,
): void {
  let down: { pointerId: number; point: Point; ring: RingIndex | null; timeStamp: number } | null =
    null;

  const pointOf = (e: PointerEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  canvas.addEventListener("pointerdown", (e) => {
    const layout = getLayout();
    if (!layout) return;
    const point = pointOf(e);
    // Capture keeps pointerup coming when a drag is released outside the canvas.
    canvas.setPointerCapture(e.pointerId);
    // The ring of a tap is decided at touch-down.
    down = {
      pointerId: e.pointerId,
      point,
      ring: ringAt(layout, point.x, point.y),
      timeStamp: e.timeStamp,
    };
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!down || down.pointerId !== e.pointerId) return;
    const { point, ring, timeStamp } = down;
    down = null;
    const up = pointOf(e);
    const layout = getLayout();
    // A drag that ends on the ring it started on stays a tap on that ring.
    const sameRing = ring !== null && layout !== null && ringAt(layout, up.x, up.y) === ring;
    const gesture = { down: point, up, durationMs: e.timeStamp - timeStamp, sameRing };
    if (classifyGesture(gesture) === "swipe") {
      // A swipe counts wherever it started on the board.
      onInput({ type: "swipe" }, { dx: up.x - point.x, dy: up.y - point.y });
    } else if (ring !== null) {
      onInput({ type: "tap", ring });
    }
  });

  canvas.addEventListener("pointercancel", (e) => {
    if (down?.pointerId === e.pointerId) down = null;
  });
}
