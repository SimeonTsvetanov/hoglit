// Opens a book: puts its chapters, piece by piece, into the pages. Where a turn or a jump leads stands in moves.ts.
import type { OpenPages, PagesOptions, Result } from "@app/core/contracts";
import "../vendor/foliate-js/paginator.js"; // makes the element <foliate-paginator> known
import type { Paginator } from "../vendor/foliate-js/paginator.js";
import { findOpening } from "./book-places.ts";
import { readChapterText } from "./chapter-text.ts";
import { createPieceMarks, describeSelection, type PieceMarks } from "./marks-in-piece.ts";
import { createMoves, type PieceViewer } from "./moves.ts";
import {
  createNearChapters,
  isLastPiece,
  type NearChapters,
  type PieceInBook,
} from "./near-chapters.ts";
import { createPicturesInTurn } from "./page-pictures.ts";
import { createPageSlide, type PageSlide } from "./page-slide.ts";
import { createPageTurner, type PageTurner } from "./page-turner.ts";
import { isShownOnPage, planAfterPaint } from "./when-shown.ts";
import { passOnInput } from "./pass-on-input.ts";
import { prepareChapter } from "./prepare-chapter.ts";

/**
 * The two walls between a book and the reader that this module builds itself. The third, the security policy, belongs to the
 * page. They are an argument so that the tests can take one away and see whether the others hold. The app leaves the argument
 * out and gets both.
 */
export interface Walls {
  /** The cleaning: makes a chapter ready to be put into its frame. */
  readonly prepare: typeof prepareChapter;
  /** The locked frame: the paginator makes one that runs no script, unless it is told otherwise. */
  readonly createPaginator: () => Paginator;
}

const WALLS: Walls = {
  prepare: prepareChapter,
  createPaginator: () => document.createElement("foliate-paginator"),
};

/**
 * Shows a book from `options.place` on, or from its beginning. Resolves when the text can be read; the pictures follow. When
 * `host` leaves the page before that, it resolves too, and the pages are closed already.
 *
 * @returns The failure of the publication when it cannot give the chapter. Then `host` was not touched.
 */
export async function openPages(
  options: PagesOptions<HTMLElement>,
  { prepare, createPaginator }: Walls = WALLS,
): Promise<Result<OpenPages>> {
  const chapters = createNearChapters(options.publication, prepare);
  const opening = await findOpening(options.place, chapters);
  if (!opening.ok) return opening;

  const paginator = createPaginator();
  const slide = createPageSlide(paginator, options.slideMs);
  const marks = createPieceMarks();
  const viewer = createPieceViewer(options, { paginator, slide, marks }, chapters);
  const showing = viewer.show(opening.value);
  const moves = createMoves(viewer, chapters, opening.value);
  if (!(await isShownOnPage(showing, paginator))) viewer.close();
  const { deselect } = viewer;
  const turn: OpenPages["turn"] = async (way) => {
    deselect(); // because what is selected stays behind on the old page
    const turned = await moves.turn(way);
    slide.settle(); // when nothing has turned: at the end of the book, or after a failure
    return turned;
  };
  const goTo: OpenPages["goTo"] = (place, begin) => {
    deselect();
    return moves.goTo(place, begin);
  };
  const wear: OpenPages["wear"] = (next) => {
    deselect(); // because the letters move away from under the handles
    return moves.wear(next);
  };
  const seenMarks = (): readonly string[] =>
    viewer.where() === undefined
      ? []
      : marks.seenOn(paginator.page, (box) => paginator.pageAt(box));
  const value: OpenPages = {
    ...moves,
    ...{ turn, goTo, wear, seenMarks, deselect },
    mark: marks.set,
    readText: (chapter) => readChapterText(options.publication, chapter),
    close: viewer.close,
  };
  return { ok: true, value };
}

/**
 * Says which page is shown. Only for pages that are in the window: once they are taken out of it they have no size any more, and
 * the last page seems to be none.
 */
function placeIn(
  at: PieceInBook,
  turner: PageTurner,
  chapters: NearChapters,
): ReturnType<PieceViewer["where"]> {
  const isEnd = turner.isLastPage() && isLastPiece(at, chapters);
  return { at, letter: turner.letter(), isEnd };
}

/** What the pieces of a book are shown with. */
interface PieceParts {
  readonly paginator: Paginator;
  readonly slide: PageSlide;
  readonly marks: PieceMarks;
}

function createPieceViewer(
  { host, publication, dress, glass, isMiddle, onSelect, ...hands }: PagesOptions<HTMLElement>,
  { paginator, slide, marks }: PieceParts,
  chapters: NearChapters,
): PieceViewer & Pick<OpenPages, "deselect"> {
  let at: PieceInBook | undefined;
  let frame: Document | undefined;
  let worn = dress;
  const { listenIn, deselect } = passOnInput({
    ...hands,
    host,
    around: paginator,
    turning: { paginator, slide },
    findMark: marks.findAt,
    openPicture: (target, across) => pictures.openAt(target, across),
    onSelect: (range) => onSelect?.(range && at && describeSelection(at, range, host)),
  });
  const turner = createPageTurner({
    host,
    paginator,
    dress,
    onFrame: (loaded) => {
      frame = nameFrame(loaded, publication.title);
      slide.begin(frame);
      listenIn(frame);
    },
    onFilled: (elements) => {
      if (at && frame) marks.enter(at, frame);
      pictures.fill(elements);
    },
    onShown: planAfterPaint(() => {
      if (at === undefined) return;
      pictures.draw();
      planAround(at, chapters);
    }),
  });
  const pictures = createPicturesInTurn({
    ...{ publication, pages: turner, glass, isMiddle, dress: () => worn },
  });
  return {
    deselect,
    show: async ({ at: next, from }, way) => {
      at = next;
      await turner.show(pieceAt(next), from);
      if (way !== undefined) slide.turned(way);
    },
    turn: (way) => turnAndSlide(way, turner, slide),
    wear: async (next) => {
      worn = next;
      if (at) await turner.wear(next);
    },
    where: () => (host.isConnected ? at && placeIn(at, turner, chapters) : undefined),
    close: () => {
      if (at === undefined) return;
      at = undefined;
      pictures.release();
      turner.close();
    },
  };
}

async function turnAndSlide(
  way: Parameters<PageTurner["turn"]>[0],
  turner: PageTurner,
  slide: PageSlide,
): Promise<{ readonly ok: true; readonly value: boolean }> {
  const hasTurned = await turner.turn(way);
  if (hasTurned) slide.turned(way);
  return { ok: true, value: hasTurned };
}

/** Keeps the chapters around a piece, and reads the next one before its end is there. */
function planAround({ chapter, piece, pieces }: PieceInBook, chapters: NearChapters): void {
  chapters.keepAround(chapter);
  if (piece === pieces.length - 1) chapters.readAhead(chapter + 1);
}

/** A screen reader says it on the way into the frame. */
function nameFrame(frame: Document, title: string): Document {
  frame.defaultView?.frameElement?.setAttribute("aria-label", title);
  return frame;
}

function pieceAt({ chapter, piece, pieces }: PieceInBook): PieceInBook["pieces"][number] {
  const found = pieces[piece];
  if (found !== undefined) return found;
  throw new Error(
    `Chapter ${String(chapter)} has no piece ${String(piece)}. Count them in \`pieces\`.`,
  );
}
