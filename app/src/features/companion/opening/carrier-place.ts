// Where the hedgehog stands to lift a book off the shelf, and how it hops out of the window with it. Only numbers, in CSS pixels.
import type { FlightTarget } from "../../../shell/motion/index.ts";

/** The hedgehog is about as wide as the cover, but never too small to be seen, and no giant. */
const BESIDE = 1.25;
const LEAST = 96;
const MOST = 220;
/** Where the raised paws are on its drawing, by its height. */
const PAWS_AT = 0.16;
/** So far one hop goes, and so many there are. */
const HOP = 150;
const FEWEST_HOPS = 2;
const MOST_HOPS = 5;

interface Room {
  readonly width: number;
  readonly height: number;
}

/** Returns the square of its drawing: under the book, and inside the window also when the book lies at its lower edge. */
export function carrierAt(book: FlightTarget, { width, height }: Room): FlightTarget {
  const size = Math.min(MOST, Math.max(LEAST, book.width * BESIDE));
  const left = book.left + book.width / 2 - size / 2;
  return {
    left: Math.min(Math.max(left, 0), width - size),
    top: Math.min(book.top + book.height - size * PAWS_AT, height - size),
    width: size,
    height: size,
  };
}

/** Says how far the corner of a book goes from its place, when the hedgehog holds it over its head and it is that large. */
export function heldOver(
  figure: FlightTarget,
  book: FlightTarget,
  size: number,
): { readonly x: number; readonly y: number } {
  return {
    x: figure.left + figure.width / 2 - book.left - (book.width * size) / 2,
    y: figure.top + figure.height * PAWS_AT - book.top - book.height * size,
  };
}

/** The way out of the window. Backwards it is the way in. */
export interface Stride {
  /** To the nearer edge and beyond it, so that nothing is left to be seen. Below 0 to the left. */
  readonly far: number;
  readonly hops: number;
  /** How high each hop is. */
  readonly high: number;
}

/** Measures it, from where the hedgehog stands with the book over its head. */
export function strideOut(book: FlightTarget, figure: FlightTarget, windowWidth: number): Stride {
  const middle = figure.left + figure.width / 2;
  const beyond = Math.max(book.width, figure.width);
  const far = middle < windowWidth / 2 ? -(middle + beyond) : windowWidth - middle + beyond;
  const hops = Math.min(MOST_HOPS, Math.max(FEWEST_HOPS, Math.round(Math.abs(far) / HOP)));
  return { far, hops, high: figure.height * 0.22 };
}
