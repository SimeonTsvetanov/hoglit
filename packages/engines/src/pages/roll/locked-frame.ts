// A frame for one piece of a roll, as locked as the one of the copied paginator: it runs no script
// (docs/adr/002-how-a-page-of-a-book-is-shown.md).
import type { ChapterFrameDocument } from "../../vendor/foliate-js/paginator.js";
import { makeSheet } from "../prepare-chapter.ts";

/** A frame that waits for a piece. */
export interface LockedFrame {
  readonly element: HTMLIFrameElement;
  readonly document: ChapterFrameDocument;
  /** Sets the styles of ours: those that yield to the book, and those that do not. */
  readonly setStyles: (styles: readonly [before: string, after: string]) => void;
}

/** A page with nothing on it. Without a title some screen readers read its address. */
const EMPTY_PAGE = "<!doctype html><title>.</title><body></body>";

/**
 * Puts a frame into a root.
 *
 * @param name - A screen reader says it on the way into the frame.
 * @param gone - Resolves when the book is closed: a frame that has left the page never loads.
 * @returns Nothing when the book was closed first.
 */
export async function openLockedFrame(
  root: ShadowRoot,
  name: string,
  gone: Promise<undefined>,
): Promise<LockedFrame | undefined> {
  const element = document.createElement("iframe");
  element.setAttribute("sandbox", "allow-same-origin"); // no "allow-scripts": this is the wall
  element.setAttribute("scrolling", "no");
  element.setAttribute("aria-label", name);
  Object.assign(element.style, { display: "block", border: "0", margin: "0 auto", height: "0" });
  element.setAttribute("srcdoc", EMPTY_PAGE); // ours, and never a text of the book
  const { promise: loaded, resolve } = Promise.withResolvers<true>();
  element.addEventListener("load", () => {
    resolve(true);
  });
  root.append(element);
  if ((await Promise.race([loaded, gone])) === undefined) return undefined;
  const { contentDocument } = element;
  return contentDocument === null
    ? undefined
    : { element, ...prepareDocument(contentDocument as ChapterFrameDocument) }; // because the next lines make it one
}

function prepareDocument(frame: ChapterFrameDocument): Pick<LockedFrame, "document" | "setStyles"> {
  const [before, after] = [makeSheet(frame, ""), makeSheet(frame, "")];
  const setBookSheets: ChapterFrameDocument["setBookSheets"] = (sheets) => {
    frame.adoptedStyleSheets = [before, ...sheets, after];
  };
  setBookSheets([]);
  return {
    document: Object.assign(frame, { setBookSheets }),
    setStyles: ([yielding, ours]) => {
      before.replaceSync(yielding);
      after.replaceSync(ours);
    },
  };
}
