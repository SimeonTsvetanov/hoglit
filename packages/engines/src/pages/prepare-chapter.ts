// Makes a chapter ready to be shown: cleaned, cut into pieces, and its styles fitted to a page.
import type { ChapterDocument } from "@app/core/contracts";
import type { ChapterFrameDocument } from "../vendor/foliate-js/paginator.js";
import { cleanChapter, type CleanChapter, type StyledElement } from "./cleaning/clean-chapter.ts";
import { cutChapter } from "./cut-chapter.ts";
import { fitStyle } from "./page-styles.ts";
import { findSentenceStart } from "./paragraphs.ts";

/** A piece of a chapter, or a whole short one, that only waits for a frame. */
export interface ReadyPiece {
  /** All its text. Those of the pieces, one after another, are the text of the chapter, letter by letter. */
  readonly text: string;
  /** Returns the offset at which the sentence around a character begins: at its first letter, or at a space in front of it. */
  readonly findSentenceStart: (offset: number) => number;
  /**
   * Puts a copy of the piece into a frame, in the place of what stands there.
   *
   * @returns The elements in the frame that show a picture of the book, in the order of the text. `data-picture` holds the
   * name.
   */
  readonly fill: (frame: ChapterFrameDocument) => readonly Element[];
}

/**
 * Cleans a chapter, cuts it and makes its pieces ready. There is at least one.
 *
 * @param bookLanguage - The language of the book, for a chapter that names none.
 */
export function prepareChapter(chapter: ChapterDocument, bookLanguage = ""): readonly ReadyPiece[] {
  const clean = cleanChapter(chapter);
  const styles = clean.styles.map(fitStyle);
  // Without a language the browser breaks lines, hyphenates and draws Cyrillic letters by the language of the app.
  const language = clean.root.lang === "" ? bookLanguage : clean.root.lang;
  return cutChapter(clean).map((piece) => ({
    text: piece.body.textContent,
    findSentenceStart: (offset) => findSentenceStart(piece.body, offset, language),
    fill: (frame) => fillFrame(frame, { ...piece, styles }, language),
  }));
}

function fillFrame(
  frame: ChapterFrameDocument,
  { root, body, ownStyles, styles }: CleanChapter,
  language: string,
): readonly Element[] {
  const page = frame.documentElement;
  page.lang = language;
  page.dir = root.dir;
  page.className = root.className; // the styles of the book speak of it
  // Copied and not moved: the reader may turn back to this piece.
  const copy = frame.importNode(body, true);
  const copies = listAll(copy);
  // The policy refuses a `style` that is written into the page, but not one that a script sets.
  for (const [index, element] of listAll(body).entries()) {
    const style = ownStyles.get(element);
    const twin = copies[index];
    if (style !== undefined && twin !== undefined) twin.style.cssText = fitStyle(style);
  }
  frame.body.replaceWith(copy);
  frame.setBookSheets(styles.map((text) => makeSheet(frame, text)));
  return [...copy.querySelectorAll("[data-picture]")];
}

/** Returns an element and all in it, in the order of the text: so an element and its copy have the same number. */
function listAll(element: HTMLElement): readonly StyledElement[] {
  return [element, ...element.querySelectorAll<StyledElement>("*")];
}

/** Makes a style sheet by script. A page takes only one that was made in its own window. */
export function makeSheet({ defaultView }: Document, text: string): CSSStyleSheet {
  if (defaultView === null) throw new Error("The frame of the chapter is gone. Fill it on `load`.");
  const sheet = new defaultView.CSSStyleSheet();
  sheet.replaceSync(text);
  return sheet;
}
