// Cuts a chapter as engine.pages does, for the specs that look at the pieces or the sentences and not at the page.
import { cleanChapter } from "../../../../packages/engines/src/pages/cleaning/clean-chapter.ts";
import { cutChapter } from "../../../../packages/engines/src/pages/cut-chapter.ts";
import { findSentenceStart } from "../../../../packages/engines/src/pages/paragraphs.ts";

/** What came of a chapter. */
interface Cut {
  /** The markup of each piece. */
  readonly pieces: readonly string[];
  /** Whether together they have every letter. */
  readonly isComplete: boolean;
}

/** Cuts the body of a chapter, and returns the markup of each piece and whether together they have every letter. */
export function cut(html: string): Cut {
  const { textContent } = cleanChapter({ html, styles: [] }).body;
  const pieces = cutChapter(cleanChapter({ html, styles: [] })).map(({ body }) => body);
  const isComplete = pieces.map((piece) => piece.textContent).join("") === textContent;
  return { pieces: pieces.map((piece) => piece.getHTML()), isComplete };
}

/** Cuts the text of a chapter where a place can begin, which is where a sentence does. */
export function cutIntoSentences(html: string): readonly string[] {
  const { body } = cleanChapter({ html, styles: [] });
  const text = body.textContent;
  const starts = new Set(
    Array.from({ length: text.length }, (_, offset) => findSentenceStart(body, offset, "en")),
  );
  const sorted = [...starts].toSorted((a, b) => a - b);
  return sorted.map((start, index) => text.slice(start, sorted[index + 1]));
}
