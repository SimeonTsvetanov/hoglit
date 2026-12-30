// Opens a book as one long roll: chapter after chapter, moved by the finger, until the book ends.
import type { OpenPages, PagesOptions, Result } from "@app/core/contracts";
import { findOpening } from "../book-places.ts";
import { readChapterText } from "../chapter-text.ts";
import { createMoves } from "../moves.ts";
import { createNearChapters } from "../near-chapters.ts";
import { prepareChapter } from "../prepare-chapter.ts";
import { isShownOnPage } from "../when-shown.ts";
import { RollViewer } from "./roll-viewer.ts";

/**
 * Shows a book from `options.place` on, or from its beginning. Resolves when the text can be read; the pictures follow. When `host`
 * leaves the page before that, it resolves too, and the roll is closed already.
 *
 * @returns The failure of the publication when it cannot give the chapter. Then `host` was not touched.
 */
export async function openRoll(options: PagesOptions<HTMLElement>): Promise<Result<OpenPages>> {
  const chapters = createNearChapters(options.publication, prepareChapter);
  const opening = await findOpening(options.place, chapters);
  if (!opening.ok) return opening;

  const viewer = new RollViewer(options, chapters, () => options.onScroll?.(moves.shown()));
  const showing = viewer.show(opening.value);
  const moves = createMoves(viewer, chapters, opening.value);
  if (!(await isShownOnPage(showing, viewer.element))) viewer.close();
  /** What is selected ends with every movement that the hand does not make. */
  const first =
    <Given extends readonly unknown[], Answer>(move: (...given: Given) => Answer) =>
    (...given: Given): Answer => {
      viewer.deselect();
      return move(...given);
    };
  const value: OpenPages = {
    shown: moves.shown,
    turn: first(moves.turn),
    goTo: first(moves.goTo),
    wear: first(moves.wear),
    seenMarks: () => viewer.seenMarks(),
    mark: (marks) => {
      viewer.mark(marks);
    },
    deselect: () => {
      viewer.deselect();
    },
    close: () => {
      viewer.close();
    },
    readText: (chapter) => readChapterText(options.publication, chapter),
  };
  return { ok: true, value };
}
