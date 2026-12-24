// How the pages of a book look, read from the style of the place where they stand.
import type { PageDress } from "@app/core/contracts";

/**
 * Returns the dress of the pages. The size, the line height and the two colours are those of `.reader-host` in
 * ui/reader-screen.css, because only there the values of the look and the reader's own text size become pixels and colours.
 * The rest is set here.
 *
 * TODO(W1-36): the pages do not use the colours and the margins yet.
 * TODO(W1-37): the reading fonts. The pages do not see the fonts of the app, so until then they have the one of the device.
 * TODO(W1-38): what the reader has chosen in the Text sheet. TODO(W1-43): two pages in a wide window, none on the hinge.
 *
 * @param host - The element that the pages will fill, already in the window.
 */
export function readDress(host: HTMLElement): PageDress {
  const { fontSize, lineHeight, color, backgroundColor } = getComputedStyle(host);
  const size = Number.parseFloat(fontSize);
  return {
    font: { name: "serif", files: [] },
    size,
    lineSpacing: Number.parseFloat(lineHeight) / size,
    margins: size,
    textColour: color,
    paperColour: backgroundColor,
    usesPublisherStyle: true,
    columns: { count: 1, gap: 0 },
  };
}
