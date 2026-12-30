// A piece of a roll whose text stands there: its frame, dressed and as high as the text, with its pictures and marks.
import type { PictureGlass, Publication } from "@app/core/contracts";
import { createBoxFitter } from "../fit-boxes.ts";
import { createPieceMarks, type PieceMarks } from "../marks-in-piece.ts";
import type { PieceInBook } from "../near-chapters.ts";
import { letFontIn } from "../page-fonts.ts";
import { replaceInks } from "../page-inks.ts";
import type { OpenPictureAt } from "../picture-glasses.ts";
import { createPagePictures, type PagePictures } from "../page-pictures.ts";
import { styleOfPages } from "../page-styles.ts";
import { chooseTabStop } from "../pass-on-input.ts";
import type { ReadyPiece } from "../prepare-chapter.ts";
import { boxesIn, type BoxOf, findFirstBelow } from "./first-below.ts";
import type { LockedFrame } from "./locked-frame.ts";
import { lieFlat, type RollRoom, widthOf } from "./roll-room.ts";

/** A piece with its text. All heights count from the beginning of the piece. */
export interface StandingPiece {
  readonly at: PieceInBook;
  readonly text: ReadyPiece;
  readonly marks: PieceMarks;
  readonly boxOf: BoxOf;
  /** Returns the first letter that is seen below a line, or nothing when all text stands above it. */
  readonly firstBelow: (line: number) => number | undefined;
  /** Brings the font of a dress. It is there at once when it was there before. */
  readonly bringFont: (room: RollRoom) => Promise<void> | undefined;
  /** Dresses the text and lays it out. */
  readonly wear: (room: RollRoom) => void;
  /** Lays it out once more, because something in it has another size now. */
  readonly layAgain: () => void;
  /** Opens the picture under a tap, when it can be looked at closely. */
  readonly openPicture: OpenPictureAt;
  /** Draws the pictures around the window, which begins at `from`. */
  readonly drawPictures: (from: number, height: number) => void;
  readonly height: () => number;
  readonly release: () => void;
}

/** What it is made of. */
interface StandingParts {
  readonly at: PieceInBook;
  readonly frame: LockedFrame;
  readonly publication: Publication;
  readonly glass: PictureGlass | undefined;
  readonly room: RollRoom;
  /** Something in it has another size, such as a picture that has arrived. */
  readonly onGrown: () => void;
}

/** So often a piece may get lower without anybody having asked for it. A book whose styles go round in a circle would never rest. */
const MOST_SHRINKS = 8;

/** Puts a piece into its frame and lays it out. */
export function standPiece({
  at,
  frame,
  publication,
  glass,
  room,
  onGrown,
}: StandingParts): StandingPiece {
  const { document: page, element } = frame;
  const text = textAt(at);
  const marks = createPieceMarks();
  const layout = followHeight(frame);
  let worn = room;
  let window = { from: 0, height: room.height };
  let pictures: PagePictures | undefined;

  const fill = (): void => {
    const elements = text.fill(page, worn.dress.usesPublisherStyle);
    pictures?.release();
    pictures = createPagePictures({
      ...{ publication, elements, glass, dress: () => worn.dress, isRoll: true },
      pages: { page: () => 0, pageOf: (one) => windowOf(one, window) },
    });
    chooseTabStop(page);
    marks.enter(at, page);
  };
  const wear = (next: RollRoom): void => {
    // The styles of the book cannot be taken off a text that stands, so it comes anew.
    const isOtherText = next.dress.usesPublisherStyle !== worn.dress.usesPublisherStyle;
    worn = next;
    if (isOtherText || pictures === undefined) fill();
    frame.setStyles(styleOfPages(next.dress));
    element.style.width = `${String(widthOf(next))}px`;
    lieFlat(page, next, at);
    replaceInks(page, text.inks, next.dress);
    layout.begin();
    pictures?.lay();
  };
  wear(room);
  const watcher = watchGrowth(page, onGrown);
  return {
    ...{ at, text, marks, wear },
    layAgain: () => {
      layout.layAgain();
      pictures?.lay();
    },
    boxOf: (offset) => boxesIn(page.body)(offset),
    firstBelow: (line) => findFirstBelow(text.text, boxesIn(page.body), line),
    bringFont: ({ dress }) => letFontIn(page, dress.font),
    openPicture: (target, across) => pictures?.openAt(target, across) ?? false,
    drawPictures: (from, height) => {
      window = { from, height };
      pictures?.draw();
    },
    height: layout.height,
    release: () => {
      watcher.end();
      pictures?.release();
      element.remove();
    },
  };
}

/** Makes a frame as high as its text. */
function followHeight({ document: page, element }: LockedFrame): {
  readonly begin: () => void;
  readonly layAgain: () => void;
  readonly height: () => number;
} {
  const fitBoxes = createBoxFitter(true);
  let tall = 0;
  let shrinks = 0;
  const layAgain = (): void => {
    fitBoxes(page.body);
    const next = Math.ceil(page.documentElement.getBoundingClientRect().height);
    if (next === 0) return; // the app hides the book, and lays it out again when it is seen
    if (next < tall) shrinks += 1;
    tall = shrinks > MOST_SHRINKS ? Math.max(tall, next) : next;
    element.style.height = `${String(tall)}px`;
  };
  return {
    layAgain,
    begin: () => {
      shrinks = 0;
      layAgain();
    },
    height: () => tall,
  };
}

function textAt({ chapter, pieces, piece }: PieceInBook): ReadyPiece {
  const text = pieces[piece];
  if (text !== undefined) return text;
  throw new Error(
    `Chapter ${String(chapter)} has no piece ${String(piece)}. See near-chapters.ts.`,
  );
}

/** Says how many windows below the one that is seen an element begins, or nothing when it is not drawn. */
function windowOf(
  element: Element,
  { from, height }: { readonly from: number; readonly height: number },
): number | undefined {
  const [box] = element.getClientRects();
  if (box === undefined) return undefined;
  const isSeen = box.top < from + height && box.bottom > from;
  return isSeen ? 0 : Math.floor((box.top - from) / height);
}

/** Tells of each new size of what stands in a frame. */
function watchGrowth(page: Document, onGrown: () => void): { readonly end: () => void } {
  const watcher = new ResizeObserver(onGrown);
  watcher.observe(page.documentElement);
  // Firefox tells our window nothing about an element in a frame (its bug 1832939), but of these it does. They do not bubble.
  for (const type of ["load", "toggle"]) page.addEventListener(type, onGrown, true);
  return {
    end: () => {
      watcher.disconnect();
    },
  };
}
