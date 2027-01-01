// A page with few colours says for each letter which one it has.
import type { Bytes } from "@app/core/contracts";
import { unpackBzz } from "../coder/unpack-bzz.ts";
import { b16 } from "../document/large-numbers.ts";
import { MOST_LETTERS } from "../limits.ts";

/** A colour: red, green and blue. */
export type Colour = readonly [red: number, green: number, blue: number];

/** The colours of the letters. */
export interface Palette {
  /** Returns the colour of a letter, by its number on the page. */
  readonly colourOf: (letter: number) => Colour;
}

const BLACK: Colour = [0, 0, 0];
/** In the first byte: a list says which letter has which colour. */
const HAS_LIST = 0x80;

/** Reads the colours. */
export function readPalette(bytes: Bytes): Palette {
  const count = b16(bytes, 1);
  const colours = Array.from({ length: count }, (_, colour): Colour => {
    const [blue = 0, green = 0, red = 0] = bytes.subarray(3 + colour * 3);
    return [red, green, blue];
  });
  const isListed = ((bytes[0] ?? 0) & HAS_LIST) !== 0;
  // Before the list stands how many letters it has, in three bytes.
  const list = isListed ? unpackBzz(bytes.subarray(6 + count * 3), MOST_LETTERS * 2) : undefined;
  return {
    colourOf: (letter) => colours[list === undefined ? 0 : b16(list, letter * 2)] ?? BLACK,
  };
}
