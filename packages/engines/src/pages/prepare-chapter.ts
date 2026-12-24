// Puts a cleaned chapter into its empty frame.
import type { ChapterDocument } from "@app/core/contracts";
import type { ChapterFrameDocument } from "../vendor/foliate-js/paginator.js";
import { cleanChapter } from "./clean-chapter.ts";
import { STYLE_OF_TABLES } from "./page-limits.ts";

/** A chapter that only waits for its frame. */
export interface ReadyChapter {
  /** Puts it into the frame, which has to be empty. Once: the elements move there. */
  readonly fill: (frame: ChapterFrameDocument) => void;
  /** Its elements that show a picture of the book, in the order of the text. `data-picture` holds the name. */
  readonly pictures: readonly Element[];
}

/**
 * Cleans a chapter and makes it ready for its frame.
 *
 * @param bookLanguage - The language of the book, for a chapter that names none.
 */
export function prepareChapter(chapter: ChapterDocument, bookLanguage = ""): ReadyChapter {
  const { root, body, ownStyles, pictures, styles } = cleanChapter(chapter);
  const fill = (frame: ChapterFrameDocument): void => {
    const page = frame.documentElement;
    // Without a language the browser breaks lines, hyphenates and draws Cyrillic letters by the language of the app.
    page.lang = root.lang === "" ? bookLanguage : root.lang;
    page.dir = root.dir;
    page.className = root.className; // the styles of the book speak of it
    // Moved and not copied: `ownStyles` and `pictures` speak of these very elements.
    frame.body.replaceWith(frame.adoptNode(body));
    // The policy refuses a `style` that is written into the page, but not one that a script sets.
    for (const [element, style] of ownStyles) element.style.cssText = style;
    frame.setBookSheets([...styles, STYLE_OF_TABLES].map((text) => makeSheet(frame, text)));
  };
  return { fill, pictures };
}

/** Makes a style sheet by script. A page takes only one that was made in its own window. */
export function makeSheet({ defaultView }: Document, text: string): CSSStyleSheet {
  if (defaultView === null) throw new Error("The frame of the chapter is gone. Fill it on `load`.");
  const sheet = new defaultView.CSSStyleSheet();
  sheet.replaceSync(text);
  return sheet;
}
