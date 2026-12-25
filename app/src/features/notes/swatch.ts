// How a colour of the highlights looks on the screens of the app: as on white paper, whatever page the reader has.
import { HIGHLIGHT_COLOURS, highlightOn, writeHex } from "@app/core/library";

const PAPER = { ink: [0, 0, 0], paper: [255, 255, 255] } as const;

/**
 * Returns the `ref` that gives an element the colour of a highlight, under the names that the style files ask for. A bookmark has
 * none, and neither has a colour that this version does not know: then the usual one of the style file holds.
 *
 * @example
 * <span className="notes-quote" ref={colouredWith(note.colour)}>
 */
export function colouredWith(code: string | undefined): (element: HTMLElement | null) => void {
  const colour = HIGHLIGHT_COLOURS.find((known) => known === code);
  return (element) => {
    if (element === null) return;
    if (colour === undefined) {
      element.style.removeProperty("--note-colour");
      return;
    }
    element.style.setProperty("--note-colour", writeHex(highlightOn(colour, PAPER)));
    element.style.setProperty("--note-ink", writeHex(PAPER.ink));
  };
}
