// The one place where a chapter is cleaned, whichever engine opened the book: the first of the three walls between a book
// and the reader (docs/adr/002-how-a-page-of-a-book-is-shown.md). It keeps what is on our lists and nothing else, so a
// trick that nobody has thought of yet stays outside too.
//
// It works on a document without a window, in which no script runs and nothing loads.
import type { ChapterDocument } from "@app/core/contracts";
import { isAllowedAttribute, judgeElement } from "./allowed-markup.ts";
import { cleanOwnStyle, cleanStyleSheet } from "./clean-styles.ts";

/** An element that can have a style of its own. */
export type StyledElement = Element & ElementCSSInlineStyle;

/** A chapter in which nothing runs and nothing leads anywhere. */
export interface CleanChapter {
  /** What the book says about the whole page: its language, its direction and its classes. */
  readonly root: { readonly lang: string; readonly dir: string; readonly className: string };
  /** The text, in no window yet. */
  readonly body: HTMLElement;
  /** What stood in `style` attributes. Apart, because the policy refuses the attribute itself. */
  readonly ownStyles: ReadonlyMap<StyledElement, string>;
  /** The style sheets of the publisher. */
  readonly styles: readonly string[];
}

/**
 * Cleans a chapter by the lists of allowed-markup.ts and allowed-styles.ts.
 *
 * @remarks
 * No text gets lost that a reader could have read: an element that is not on the list goes, and what stood in it stays. A
 * chapter as `ChapterDocument` promises it, without scripts and styles in its body, keeps every letter of its text, so the
 * places counted in it stay right.
 */
export function cleanChapter({ html, styles }: ChapterDocument): CleanChapter {
  const page = new DOMParser().parseFromString(html, "text/html");
  const root = readPart(page, "documentElement");
  const found = readPart(page, "body");
  // An old page can have a <frameset> in the place of its body. There is nothing to read in one.
  const body = found instanceof HTMLBodyElement ? found : document.createElement("body");
  const ownStyles = new Map<StyledElement, string>();
  // One for all of them: the browser corrects each range that it knows at every change, so with one for each element a long
  // chapter would take minutes.
  const range = document.createRange();
  // The list does not change while elements go, and it needs no recursion: a hostile chapter can be nested very deep.
  for (const element of [body, ...body.querySelectorAll<StyledElement>("*")]) {
    const verdict = judgeElement(element);
    if (verdict === "drop") element.remove();
    if (verdict === "unwrap") unwrap(element, range);
    if (verdict !== "keep") continue;
    const language = languageOf(element);
    if (language !== "") element.setAttribute("lang", language);
    const style = cleanOwnStyle(element.getAttribute("style") ?? "");
    if (style !== "") ownStyles.set(element, style);
    for (const attribute of [...element.attributes]) {
      if (!isAllowedAttribute(element, attribute)) element.removeAttributeNode(attribute);
    }
  }
  return {
    root: { lang: languageOf(root), dir: root.dir, className: root.className },
    body,
    ownStyles,
    styles: styles.map(cleanStyleSheet),
  };
}

/**
 * Returns a part of a page of the book, by the way in which every page answers. In Firefox and Safari `page.body` itself can
 * be a picture: that of `<img name="body">`.
 */
function readPart<Name extends "body" | "documentElement">(
  page: Document,
  name: Name,
): Document[Name] {
  return Reflect.get(Document.prototype, name, page);
}

/** Returns the language that an element names. An EPUB 2 writes only `xml:lang`, which means nothing in an HTML page. */
function languageOf(element: Element): string {
  return element.getAttribute("lang") ?? element.getAttribute("xml:lang") ?? "";
}

/**
 * Takes an element away and leaves what stood in it. It asks nothing of the element itself: in a form a field with the name
 * `before` takes the place of that method.
 */
function unwrap(element: Element, range: Range): void {
  range.selectNodeContents(element);
  const content = range.extractContents();
  range.selectNode(element);
  range.deleteContents();
  range.insertNode(content);
}
