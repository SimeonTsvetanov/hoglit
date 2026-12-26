// A book that was read to its end is held up like a cup before it goes back on the shelf. Both ways of putting a book back have this moment.
import type { Table } from "../opening/set-table.ts";
import { move } from "../opening/pieces.ts";
import { findPiece, hop, putFigure, showWords } from "./feast-pieces.ts";
import { burst } from "./sparks.tsx";

/** So much longer it takes to put such a book back, in milliseconds. */
export const TROPHY_MS = 1900;
const LIFT_MS = 260;
const LIFT = "cubic-bezier(0.3, 1.4, 0.6, 1)";
/** How large the book is over the head, by its own size. */
const SIZE = 0.62;
/** Where the raised paws are on the drawing of the hedgehog, by its height. */
const PAWS_AT = 0.16;

interface Trophy {
  readonly book: HTMLElement;
  readonly figure: HTMLElement;
  readonly table: Table;
}

/**
 * Lets the hedgehog leap into the middle, lift the book over its head and hop with it. The book stays up there for whoever puts it back.
 *
 * @returns Where the hedgehog stands from now on.
 */
export function liftTrophy(layer: HTMLElement, { book, figure, table }: Trophy): Table["figure"] {
  const own = table.book;
  const place = { ...table.figure, left: (window.innerWidth - table.figure.width) / 2 };
  const middle = place.left + place.width / 2;
  const way = { duration: LIFT_MS, fill: "forwards", easing: LIFT } as const;
  const x = middle - own.left - (own.width * SIZE) / 2;
  const y = place.top + place.height * PAWS_AT - own.top - own.height * SIZE;
  book.animate({ transform: ["none", `${move(x, y)} scale(${String(SIZE)})`] }, way);
  putFigure(figure, place);
  figure.animate({ transform: [move(table.figure.left - place.left, 0), "none"] }, way);
  hop([book, figure], { delay: LIFT_MS, times: 4, high: place.height * 0.13 });
  burst(layer, {
    x: middle,
    y: own.top + y + (own.height * SIZE) / 2,
    far: own.width * 0.95,
    delay: LIFT_MS,
  });
  const words = findPiece(layer, ".feast-words");
  words.style.top = `${(place.top + place.height).toFixed(0)}px`;
  showWords(words, { from: LIFT_MS, until: TROPHY_MS });
  return place;
}
