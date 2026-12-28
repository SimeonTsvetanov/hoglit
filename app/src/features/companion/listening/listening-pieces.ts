// What of the scene moves (listening-scene.tsx), and the ways in which it does so both when a recording is opened and when it is put back.
//
// Each thing that moves is a box, and a box has one animation for each property: only then the browser moves it by itself, while the
// page is busy with the recording or the shelf (docs/DECISIONS.md, 2026-12-28).
import { findParts } from "../bringing/find-parts.ts";
import type { Box } from "../opening/ball.ts";
import { move } from "../opening/pieces.ts";
import { type PoseName, poser } from "../opening/poses.ts";
import { liftBy } from "./lift.ts";

/** Lifted so far, in the units of their drawing, the headphones are between the raised paws. */
const LIFTED = 168;
const ON = "translateY(0)";

/** The notes are drawn on a sheet of so many units (listening-scene.tsx). A box is moved by its own size. */
const NOTE_SHEET = 24;

/** The pieces that move, each as a whole. */
export interface ListeningPieces {
  readonly sky: HTMLElement;
  readonly book: HTMLElement;
  readonly front: HTMLElement;
  readonly figure: HTMLElement;
  /** The hedgehog with all that it wears, inside the box that leaps. */
  readonly body: HTMLElement;
  readonly headphones: HTMLElement;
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
    figure: find(".opening-figure"),
    body: find(".listening-body"),
    headphones: find(".listening-headphones"),
    notes: [...find(".listening-notes").children],
  };
}

/**
 * Returns the function that lets the hedgehog stand in another way, with its headphones on its head in each.
 *
 * The headphones lie in a box of their own over the drawing, so the head does not carry them along: they are told where it is.
 */
export function poserOf({ figure, headphones }: ListeningPieces): (name: PoseName) => void {
  const stand = poser(figure);
  const { body, head } = findParts(figure, ["body", "head"]);
  const onHead = headphones.querySelector("g");
  return (name) => {
    stand(name);
    const place = [body, head].map((part) => part.getAttribute("transform") ?? "");
    onHead?.setAttribute("transform", place.join(" "));
  };
}

/** When the headphones move, in milliseconds from now, and for how long. */
interface Move {
  readonly at: number;
  readonly duration: number;
}

/**
 * Holds the headphones up, and puts them on when it is time. The hedgehog gives way a little under them.
 *
 * Both wait from the first moment on, each as the one animation of its box: what a timer started later would begin late on a
 * busy page, and no longer together with the leap.
 */
export function putOn({ headphones, body }: ListeningPieces, { at, duration }: Move): void {
  const lifted = `translateY(${liftBy(LIFTED, headphones)})`;
  headphones.animate(
    { transform: [lifted, ON] },
    { delay: at, duration, fill: "both", easing: "ease-in" },
  );
  // On the box inside the one that leaps: two animations that move one box in the same way are both left to the page.
  body.animate(
    { transform: ["scale(1)", "scale(1.05, 0.92)", "scale(1)"] },
    { delay: at + duration * 0.8, duration: 160, easing: "ease-out" },
  );
}

/** Takes the headphones off again when it is time. They wait on the head until then. */
export function takeOff({ headphones }: ListeningPieces, { at, duration }: Move): void {
  const lifted = `translateY(${liftBy(LIFTED, headphones)})`;
  headphones.animate(
    { transform: [ON, lifted] },
    { delay: at, duration, fill: "forwards", easing: "ease-in" },
  );
}

/** The hedgehog sways from one side to the other. */
export function sway({ figure }: ListeningPieces): void {
  figure.animate(
    { rotate: ["0deg", "-5deg", "0deg", "5deg", "0deg"] },
    { duration: 520, iterations: Infinity, easing: "ease-in-out" },
  );
}

/** Writes where a note is and how large, in the units of its sheet. */
function noteAt(x: number, y: number, size: number): string {
  const part = (units: number): string => `${((units * 100) / NOTE_SHEET).toFixed(3)}%`;
  return `translate(${part(x)}, ${part(y)}) scale(${String(size)})`;
}

/** It sways with what it hears, and notes rise: the sound goes on. */
export function hum(pieces: ListeningPieces): void {
  sway(pieces);
  const { notes } = pieces;
  for (const [at, note] of notes.entries()) {
    const aside = (at - 1) * 8;
    note.animate(
      {
        opacity: [0, 1, 0],
        transform: [
          noteAt(8 + aside * 0.5, 2, 0.3),
          noteAt(7 + aside, -8, 0.42),
          noteAt(7 + aside * 1.3, -17, 0.42),
        ],
      },
      { delay: at * 110, duration: 720, easing: "ease-out" },
    );
  }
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
