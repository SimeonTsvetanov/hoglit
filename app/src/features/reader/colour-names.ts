// What a colour is called, for whoever hears a slider and does not see it.
import type { ReaderKey } from "./words.ts";

/** Up to which place on the circle of colours each name goes. After the last one it is red again. */
const NAMES: readonly (readonly [upTo: number, name: ReaderKey])[] = [
  [15, "hue.red"],
  [42, "hue.orange"],
  [68, "hue.yellow"],
  [160, "hue.green"],
  [195, "hue.turquoise"],
  [250, "hue.blue"],
  [290, "hue.violet"],
  [340, "hue.pink"],
];

/** Names a hue from 0 to 360. */
export const nameOfHue = (hue: number): ReaderKey =>
  NAMES.find(([upTo]) => hue < upTo)?.[1] ?? "hue.red";
