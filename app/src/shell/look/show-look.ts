// Putting a look on the page. Every style asks for its values by name, so one attribute changes them all.
import type { Look } from "./looks.ts";

/** Shows a look and gives its colour to what the phone or the browser paints around the page. */
export function showLook(look: Look): void {
  const page = document.documentElement;
  if (page.dataset["look"] === look) return; // because this is asked every minute, and the styles would be computed anew
  page.dataset["look"] = look;
  // Read from the style, so that the colour stands in the file of the look alone. A test page may have no such line.
  const colour = getComputedStyle(page).getPropertyValue("--look-bar").trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colour);
}
