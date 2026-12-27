// Makes a chapter ready to be shown: cleaned, cut into pieces, and its styles fitted to a page.
import type { ChapterDocument } from "@app/core/contracts";
import { isBulgarianTag, isBulgarianText, isWrongTag } from "@app/core/text";
import type { ChapterFrameDocument } from "../vendor/foliate-js/paginator.js";
import { type CleanChapter, cleanChapter, type StyledElement } from "./cleaning/clean-chapter.ts";
import { type CutPiece, cutChapter } from "./cut-chapter.ts";
import { listInks } from "./page-inks.ts";
import { fitStyle } from "./page-styles.ts";
import { findSentenceStart } from "./paragraphs.ts";

/** A piece of a chapter, or a whole short one, that only waits for a frame. */
export interface ReadyPiece {
  /** All its text. Those of the pieces, one after another, are the text of the chapter, letter by letter. */
  readonly text: string;
  /** The language of its page: what the book says, or Bulgarian where the letters say that. */
  readonly language: string;
  /** Returns the offset at which the sentence around a character begins: at its first letter, or at a space in front of it. */
  readonly findSentenceStart: (offset: number) => number;
  /**
   * Puts a copy of the piece into a frame, in the place of what stands there.
   *
   * @param usesPublisherStyle - Whether the styles of the book come along. Without them the browser's own are left.
   * @returns The elements in the frame that show a picture of the book, in the order of the text. `data-picture` holds the
   * name.
   */
  readonly fill: (frame: ChapterFrameDocument, usesPublisherStyle: boolean) => readonly Element[];
  /** The colours that the book gives to letters, for `replaceInks`. */
  readonly inks: readonly string[];
}

/**
 * Cleans a chapter, cuts it and makes its pieces ready. There is at least one.
 *
 * @param bookLanguage - The language of the book, for a chapter that names none, or a wrong one and has too few letters to
 * tell.
 */
export function prepareChapter(chapter: ChapterDocument, bookLanguage = ""): readonly ReadyPiece[] {
  const clean = cleanChapter(chapter);
  const styles = clean.styles.map(fitStyle);
  const ownStyles = new Map(
    [...clean.ownStyles].map(([element, style]) => [element, fitStyle(style)]),
  );
  const inks = listInks([...styles, ...ownStyles.values()]);
  const language = findLanguage(clean, bookLanguage);
  if (isBulgarianTag(language)) removeWrongTags(clean.body);
  return cutChapter({ ...clean, ownStyles }).map((piece) => ({
    text: piece.body.textContent,
    language,
    findSentenceStart: (offset) => findSentenceStart(piece.body, offset, language),
    fill: (frame, usesPublisherStyle) =>
      fillFrame(frame, usesPublisherStyle ? { ...piece, styles } : withoutStyles(piece), language),
    inks,
  }));
}

/**
 * Returns the language of a chapter. Without a right one the browser breaks lines, divides words and draws Cyrillic letters by
 * the language of the app.
 */
export function findLanguage({ root, body }: CleanChapter, bookLanguage = ""): string {
  const said = root.lang === "" ? bookLanguage : root.lang;
  if (isBulgarianTag(said)) return said;
  const isBulgarian = isBulgarianText(body.textContent);
  // A title page has too few letters. When the chapters before it were Bulgarian, `bookLanguage` says so.
  const isLikeBook = isBulgarian === undefined && isBulgarianTag(bookLanguage);
  return isBulgarian === true || (isLikeBook && isWrongTag(body.textContent, said)) ? "bg" : said;
}

/** Lets Cyrillic text take the language of the page where the book says that it is English or the like. */
function removeWrongTags(body: HTMLElement): void {
  for (const element of [body, ...body.querySelectorAll("[lang]")]) {
    const tag = element.getAttribute("lang");
    if (tag !== null && isWrongTag(element.textContent, tag)) element.removeAttribute("lang");
  }
}

/** Leaves out what the publisher says about the look. The classes stay: they mean nothing any more. */
const withoutStyles = (piece: CutPiece): CutPiece => ({
  ...piece,
  ownStyles: new Map(),
  styles: [],
});

/** Puts a piece into the frame. Its styles are fitted already. */
function fillFrame(
  frame: ChapterFrameDocument,
  { root, body, ownStyles, cutStyles, styles }: CutPiece,
  language: string,
): readonly Element[] {
  const page = frame.documentElement;
  page.lang = language;
  page.dir = root.dir;
  // A book is read as it was written: no browser offers to translate its pages, or does so by itself.
  page.setAttribute("translate", "no");
  page.className = root.className; // the styles of the book speak of it
  // Copied and not moved: the reader may turn back to this piece.
  const copy = frame.importNode(body, true);
  const copies = listAll(copy);
  // The policy refuses a `style` that is written into the page, but not one that a script sets.
  for (const [index, element] of listAll(body).entries()) {
    const style = [ownStyles.get(element), cutStyles.get(element)].filter(Boolean).join("; ");
    const twin = copies[index];
    if (style !== "" && twin !== undefined) twin.style.cssText = style;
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
