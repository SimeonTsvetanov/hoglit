// What of the scene moves (listening-scene.tsx), and the ways in which it does so both when a recording starts and when it stops.
import { move } from "../opening/pieces.ts";
import type { ThrownStep } from "../opening/thrown.ts";
import type { Box } from "../opening/ball.ts";

/** Lifted so far, in the units of the drawing, the headphones are between the raised paws. */
const LIFTED = "translateY(-168px)";
const ON = "translateY(0)";

/** The pieces that move, each as a whole. */
export interface ListeningPieces {
  readonly sky: HTMLElement;
  readonly book: HTMLElement;
  readonly front: HTMLElement;
  readonly button: HTMLElement;
  readonly figure: HTMLElement;
  readonly headphones: Element;
  readonly notes: readonly Element[];
}

/** Finds them in the layer. */
export function findListeningPieces(layer: HTMLElement): ListeningPieces {
  const find = (selector: string): HTMLElement => {
    const piece = layer.querySelector<HTMLElement>(selector);
    if (piece === null) throw new Error(`listening-scene.tsx draws no ${selector}: add it there.`);
    return piece;
  };
  return {
    sky: find(".opening-sky"),
    book: find(".opening-book"),
    front: find(".listening-front"),
    button: find(".listening-button"),
    figure: find(".opening-figure"),
    headphones: find(".listening-headphones"),
    notes: [...find(".listening-notes").children],
  };
}

/** Holds the headphones up. */
export function holdUp({ headphones }: ListeningPieces): void {
  headphones.animate({ transform: [LIFTED, LIFTED] }, { duration: 0, fill: "forwards" });
}

/** Puts them on, or takes them off again. */
export function moveHeadphones(
  { headphones, figure }: ListeningPieces,
  { on, duration }: { readonly on: boolean; readonly duration: number },
): void {
  const way = on ? [LIFTED, ON] : [ON, LIFTED];
  headphones.animate({ transform: way }, { duration, fill: "forwards", easing: "ease-in" });
  if (!on) return;
  figure.animate(
    { scale: ["1", "1.05 0.92", "1"] },
    { delay: duration * 0.8, duration: 160, easing: "ease-out" },
  );
}

/** The button gives way below the paw. */
export function press({ button }: ListeningPieces): void {
  button.animate({ scale: ["1", "0.8", "1.08", "1"] }, { duration: 260, easing: "ease-out" });
}

/** The hedgehog sways with what it hears, and notes rise. */
export function hum({ figure, notes }: ListeningPieces): void {
  figure.animate(
    { rotate: ["0deg", "-5deg", "0deg", "5deg", "0deg"] },
    { duration: 520, iterations: Infinity, easing: "ease-in-out" },
  );
  for (const [at, note] of notes.entries()) {
    const aside = (at - 1) * 8;
    note.animate(
      {
        opacity: [0, 1, 0],
        transform: [
          `translate(${String(8 + aside * 0.5)}px, 2px) scale(0.3)`,
          `translate(${String(7 + aside)}px, -8px) scale(0.42)`,
          `translate(${String(7 + aside * 1.3)}px, -17px) scale(0.42)`,
        ],
      },
      { delay: at * 110, duration: 720, easing: "ease-out" },
    );
  }
}

interface Leap {
  readonly steps: readonly ThrownStep[];
  readonly delay: number;
  readonly duration: number;
}

/** Lets the hedgehog leap. */
export function leap(figure: HTMLElement, { steps, delay, duration }: Leap): void {
  figure.animate(
    steps.map(({ x, y, size }) => ({ transform: `${move(x, y)} scale(${size.toFixed(4)})` })),
    { delay, duration, fill: "both" },
  );
}

/** The cover in its place on the table. What is around it is seen as well: its shadow, and the notes. */
export const ON_TABLE: Keyframe = { transform: "none", clipPath: "inset(-150%)" };

/**
 * Brings the cover from the table onto the one in the player.
 *
 * @param target - Where that is. Most recordings have a square cover, so what the shelf adds above and below is cut off on the way.
 */
export function inPlayer(book: Box, target: Box): Keyframe {
  const size = target.width / book.width;
  const x = target.left + target.width / 2 - book.left - (book.width * size) / 2;
  const y = target.top + target.height / 2 - book.top - (book.height * size) / 2;
  const added = Math.max(0, 1 - target.height / (book.height * size)) / 2;
  return {
    transform: `${move(x, y)} scale(${size.toFixed(4)})`,
    clipPath: `inset(${(added * 100).toFixed(2)}% 0%)`,
  };
}
