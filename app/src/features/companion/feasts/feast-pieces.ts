// What of a feast moves (feast-scene.tsx), and what both feasts do alike.
import type { Box } from "../opening/ball.ts";

/** The pieces that move, each as a whole. */
export interface FeastPieces {
  readonly veil: HTMLElement;
  readonly figure: HTMLElement;
  readonly words: HTMLElement;
}

/** Finds a piece in the layer. */
export function findPiece(layer: HTMLElement, selector: string): HTMLElement {
  const piece = layer.querySelector<HTMLElement>(selector);
  if (piece === null) throw new Error(`feast-scene.tsx draws no ${selector}: add it there.`);
  return piece;
}

/** Finds them all. */
export const findFeastPieces = (layer: HTMLElement): FeastPieces => ({
  veil: findPiece(layer, ".feast-veil"),
  figure: findPiece(layer, ".feast-figure"),
  words: findPiece(layer, ".feast-words"),
});

/** Puts the hedgehog there. */
export function putFigure(figure: HTMLElement, { left, top, width, height }: Box): void {
  Object.assign(figure.style, {
    left: `${left.toFixed(1)}px`,
    top: `${top.toFixed(1)}px`,
    width: `${width.toFixed(1)}px`,
    height: `${height.toFixed(1)}px`,
  });
}

interface Span {
  readonly from: number;
  readonly until: number;
}

/** Shows the words from one moment until another. */
export function showWords(words: HTMLElement, { from, until }: Span): void {
  words.animate(
    { opacity: [0, 1], scale: ["0.6", "1.08", "1"] },
    { delay: from, duration: 260, fill: "both", easing: "ease-out" },
  );
  words.animate({ opacity: [1, 0] }, { delay: until - 160, duration: 160, fill: "forwards" });
}

interface Hops {
  readonly delay: number;
  readonly times: number;
  /** How high, in CSS pixels. */
  readonly high: number;
}

/** So long one hop takes, in milliseconds. */
export const HOP_MS = 300;

/** Lets pieces hop together. They lean back and stretch as they rise, and land softly. */
export function hop(pieces: readonly HTMLElement[], { delay, times, high }: Hops): void {
  for (const piece of pieces) {
    piece.animate(
      [
        { translate: "0 0", easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
        { translate: `0 ${(-high).toFixed(1)}px`, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { translate: "0 0" },
      ],
      { delay, duration: HOP_MS, iterations: times },
    );
  }
}
