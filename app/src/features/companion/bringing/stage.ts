// How the scene is divided. It is always 520 high; its width follows the window, so on a wide one there is more sea.
import { clamp } from "./measures.ts";

/** The two ways in which the hedgehog brings a book. */
export type SceneKind = "rope" | "fishing";

/** The height of the scene in its own units. */
export const HEIGHT = 520;

/** Where the hedgehog sits on its drawing, from the top. */
export const SEAT = 376;
/** How large the drawing is here. */
export const SCALE = 0.46;
/** The middle of the drawing, from its left. */
export const MIDDLE = 200;

/** From this width on, in CSS pixels, there is room for every single per cent. */
const FINE_FROM = 600;

/** The places in one scene. */
export interface Stage {
  readonly kind: SceneKind;
  readonly width: number;
  /** Where the hedgehog sits: the middle of its seat, on the boards. */
  readonly x: number;
  readonly y: number;
  /** Where the dock begins. It goes on to the right edge. */
  readonly dock: number;
  /** The line of the water. */
  readonly sea: number;
  /** Into how many steps the way of the book is divided. */
  readonly steps: 10 | 100;
}

/** Places everything for a window of this size, in CSS pixels. */
export function setStage(kind: SceneKind, box: Readonly<{ width: number; height: number }>): Stage {
  const width = Math.round(clamp((HEIGHT * box.width) / Math.max(1, box.height), 330, 1300));
  const places =
    kind === "rope"
      ? { x: width - 158, y: 384, dock: width - 232, sea: 246 }
      : { x: width - 118, y: 292, dock: width - 188, sea: 328 };
  return { kind, width, ...places, steps: box.width >= FINE_FROM ? 100 : 10 };
}

/** Draws a wave as long as the scene and a little longer, because it moves. */
export function waveAt(stage: Pick<Stage, "width">, y: number, high: number, long: number): string {
  const count = Math.ceil(stage.width / long) + 4;
  const one = `q${String(long / 4)} ${String(-high)} ${String(long / 2)} 0t${String(long / 2)} 0`;
  return `M${String(-long * 2)} ${String(y)}${one.repeat(count)}`;
}
