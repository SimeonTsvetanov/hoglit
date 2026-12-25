// Putting a look on the page. Every style asks for its values by name, so one attribute changes them all.
import { showBarColour } from "./bar-colour.ts";
import type { Look } from "./looks.ts";

/** Shows a look and gives its colour to what the phone or the browser paints around the page. */
export function showLook(look: Look): void {
  const page = document.documentElement;
  if (page.dataset["look"] === look) return; // because this is asked every minute, and the styles would be computed anew
  page.dataset["look"] = look;
  showBarColour(); // from the style, so that the colour stands in the file of the look alone
}
