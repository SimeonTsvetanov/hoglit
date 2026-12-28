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

/** So long the words take to come and to go, in milliseconds. */
const COME_MS = 260;
const GO_MS = 160;

/**
 * Shows the words from one moment until another.
 *
 * How clear they are is one animation from their coming to their going, and how large they are is another. A second animation of
 * their `opacity`, waiting for its moment, would keep the browser from moving them by itself: it would draw them anew in every
 * frame (one animation for each box and property: docs/DECISIONS.md, 2026-12-28).
 */
export function showWords(words: HTMLElement, { from, until }: Span): void {
  const whole = until - from;
  words.animate(
    { scale: ["0.6", "1.08", "1"] },
    { delay: from, duration: COME_MS, fill: "both", easing: "ease-out" },
  );
  words.animate(
    [
      { opacity: 0, easing: "ease-out" },
      { opacity: 1, offset: COME_MS / whole },
      { opacity: 1, offset: 1 - GO_MS / whole },
      { opacity: 0 },
    ],
    { delay: from, duration: whole, fill: "both" },
  );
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
