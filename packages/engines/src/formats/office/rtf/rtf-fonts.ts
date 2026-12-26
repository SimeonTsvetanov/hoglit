// Which encoding a font has. An RTF says it once in its list of fonts, and from then on only the number of the font.
import { pageOf, USUAL_PAGE } from "./rtf-letters.ts";

/** The fonts of one document. */
export class RtfFonts {
  readonly #pages = new Map<number, number>();
  /** The font of which the list speaks. */
  #described = 0;
  /** The font where the text names none. */
  #usual = 0;
  #pageOfDocument = USUAL_PAGE;

  /** The encoding of a text for which nothing else is said. */
  get usualPage(): number {
    return this.pageAt(this.#usual);
  }

  pageAt(font: number): number {
    return this.#pages.get(font) ?? this.#pageOfDocument;
  }

  /** Takes a word that describes the fonts. Returns whether it was one. */
  take(name: string, number: number): boolean {
    if (name === "ansicpg") this.#pageOfDocument = number;
    else if (name === "deff") this.#usual = number;
    else if (name === "f") this.#described = number;
    else if (name === "cpg") this.#pages.set(this.#described, number);
    else if (name === "fcharset") {
      this.#pages.set(this.#described, pageOf(number) ?? this.#pageOfDocument);
    } else return false;
    return true;
  }
}
