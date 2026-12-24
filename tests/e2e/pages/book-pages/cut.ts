// Cuts a chapter as engine.pages does, for the specs that look at the pieces and not at the page.
import { cleanChapter } from "../../../../packages/engines/src/pages/cleaning/clean-chapter.ts";
import { cutChapter } from "../../../../packages/engines/src/pages/cut-chapter.ts";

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
