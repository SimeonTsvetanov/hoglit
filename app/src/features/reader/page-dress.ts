// How the pages of a book look: what the reader has chosen, and for the rest what is usual.
import type { PageDress } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import { USUAL, usualSize } from "./text-steps.ts";

/**
 * Returns the dress of the pages. The three colours are those of `.reader-host` in ui/reader-screen.css, because only there
 * the page colour with its name becomes colours.
 *
 * TODO(W1-37): the reading fonts. The pages do not see the fonts of the app, so until then they have the one of the device.
 * TODO(W1-43): two pages in a wide window, none on the hinge.
 *
 * @param host - The element that the pages will fill, already in the window and with its `data-page-colour`.
 */
export function readDress(host: HTMLElement, settings: ReadingSettings): PageDress {
  const style = getComputedStyle(host);
  return {
    font: { name: "serif", files: [] },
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
