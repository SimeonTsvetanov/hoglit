// The colour that the phone or the browser paints around the page: behind the clock, and on Android behind the bar of gestures.
// It goes with the look, and with the paper of a book while one is open, or a light stripe would stand over a dark page.
//
// It stands as a value on the page and in no variable here: `first-look.ts` is a script of its own, with its own copy of this
// file, and both have to see the same.

/** The value of each look, over which that of an open book is laid. */
const BAR = "--look-bar";

/** Gives the colour that holds now to the line in the page that the phone and the browser read. A test page may have none. */
export function showBarColour(): void {
  const colour = getComputedStyle(document.documentElement).getPropertyValue(BAR).trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colour);
}

/**
 * Lets the bars go with an open page. The last word counts.
 *
 * @param page - An element that `paintPage` has painted. Without one the bars go with the look again.
 */
export function giveBarsTo(page?: HTMLElement): void {
  const { style } = document.documentElement;
  if (page === undefined) style.removeProperty(BAR);
  else style.setProperty(BAR, getComputedStyle(page).getPropertyValue("--look-paper").trim());
  showBarColour();
}
