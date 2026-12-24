// How the pages of a book look: what the reader has chosen, and for the rest what is usual.
import type { PageDress, PageFont } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import { USUAL, usualSize } from "./text-steps.ts";

/**
 * Returns the dress of the pages. The three colours are those of `.reader-host` in ui/reader-screen.css, because only there
 * the page colour with its name becomes colours.
 *
 * TODO(W1-43): two pages in a wide window, none on the hinge.
 *
 * @param host - The element that the pages will fill, already in the window and with its `data-page-colour`.
 * @param font - The one that has come (follow-font.ts), which is not always the chosen one yet.
 */
export function readDress(host: HTMLElement, settings: ReadingSettings, font: PageFont): PageDress {
  const style = getComputedStyle(host);
  return {
    font,
    size: settings.size ?? usualSize(),
    lineSpacing: settings.lineSpacing ?? USUAL.lineSpacing,
    margins: settings.margins ?? USUAL.margins,
    textColour: style.color,
    linkColour: style.getPropertyValue("--look-link-on-paper").trim(),
    paperColour: style.backgroundColor,
    usesPublisherStyle: settings.usesPublisherStyle ?? USUAL.usesPublisherStyle,
    columns: { count: 1, gap: 0 },
  };
}
