// Where the book lies while it is opened, and where the hedgehog stands beside it. All in CSS pixels of the window.
import type { FlightTarget } from "../../../shell/motion/index.ts";

/** The window. */
interface Room {
  readonly width: number;
  readonly height: number;
}

/** A place in the window. */
type Box = FlightTarget;

/** Where everything is once the book has landed. */
export interface Table {
  readonly book: Box;
  /** The square with the drawing of the hedgehog, when it stands at the open edge of the cover. */
  readonly figure: Box;
}

/** Width by height of every cover on the shelf. */
const SHAPE = 2 / 3;
/** On a monitor the book does not get larger than a book. */
const HIGHEST = 520;
/** How large the drawing of the hedgehog is beside the book, by its height. */
const FIGURE = 0.78;
/** Where in its drawing its middle and its seat are. */
const MIDDLE = 0.5;
const SEAT = 0.9;

/** Sets the book into the middle, a little to the left, so that there is room for who opens it. */
export function setTable({ width, height }: Room): Table {
  const high = Math.min(height * 0.5, (width * 0.52) / SHAPE, HIGHEST);
  const wide = high * SHAPE;
  const left = width / 2 - wide * 0.62;
  const top = (height - high) / 2;
  const size = high * FIGURE;
  return {
    book: { left, top, width: wide, height: high },
    figure: {
      left: left + wide * 1.2 - size * MIDDLE,
      top: top + high * 1.06 - size * SEAT,
      width: size,
      height: size,
    },
  };
}
