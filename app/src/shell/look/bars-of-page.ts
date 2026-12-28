// Lets the colour around the app go with the open page of a book, or a light stripe would stand over a dark one, and a cold one
// over a page in warm light.
//
// Apart from bar-colour.ts, because the script that shows the look before the first paint has a copy of that file and needs
// nothing of this one.
import { readHex, type Rgb, writeHex } from "@app/core/library";
import { BAR, showBarColour } from "./bar-colour.ts";

/**
 * Returns a colour as it is seen under a light that is laid over it and multiplies what is below.
 *
 * @param share - How much of the light there is, from 0 to 1.
 */
export function lit(colour: Rgb, light: Rgb, share: number): Rgb {
  const under = (part: number, at: 0 | 1 | 2): number =>
    Math.round(part * (1 - share * (1 - light[at] / 255)));
  return [under(colour[0], 0), under(colour[1], 1), under(colour[2], 2)];
}

/**
 * Lets the bars go with an open page. The last word counts.
 *
 * @param page - An element that `paintPage` has painted. Without one the bars go with the look again.
 * @param warmLight - How warm the light over the page is, in percent.
 */
export function giveBarsTo(page?: HTMLElement, warmLight = 0): void {
  const { style } = document.documentElement;
  if (page === undefined) {
    style.removeProperty(BAR);
  } else {
    const values = getComputedStyle(page);
    const [paper, light] = ["--look-paper", "--look-warm-light"].map((name) =>
      readHex(values.getPropertyValue(name).trim()),
    ) as [Rgb, Rgb]; // because `map` forgets that there are two
    style.setProperty(BAR, writeHex(lit(paper, light, warmLight / 100)));
  }
  showBarColour();
}
