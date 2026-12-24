// Whether somebody came to the end of a chapter or of the book by reading, and not by skipping or by a jump. Only calculates:
// record-session.ts tells it what happened, and sends the events. The rule:
//
// - The last 50 words or more that were turned decide: nobody reads faster than `canBeReadIn` allows.
// - A jump counts as skipping until a page from there on was read.
// - When a book is opened and its first page is turned at once, nobody knows yet: it may have been read yesterday. A chapter
//   that ended there is told with the next page that is read, and at the end of the book the last page decides.
import type { Locator, Outline } from "@app/core/contracts";
import { comparePlaces } from "@app/core/locator";
import {
  canBeReadIn,
  countWordsBetween,
  endsChapter,
  measureBook,
  measureLeft,
} from "@app/core/sessions";

/**
 * Fewer words say nothing about reading: the last page of a chapter can hold one line, and nobody turns it fast enough to be
 * told from a reader. So they are judged together with the pages after them. Whoever skips turns about once a second, and to
 * read 50 words takes at least three.
 */
const FEWEST_WORDS_TO_TELL = 50;

/**
 * How the reader came to the page that is open.
 *
 * - `opening`: the book was opened, and not enough words were turned since.
 * - `jump`: the same after a jump.
 * - `unknown`: the first pages after the opening were turned too fast to be read now, but may have been read before. In a book
 *   that cannot tell (see `canTell`) every turn ends here.
 * - `reading`, `skipping`: the pages turned last say so.
 */
type CameBy = "opening" | "jump" | "unknown" | "reading" | "skipping";

/** How far somebody has read since the book was opened, or since the last jump. A value: each function returns the next one. */
export interface ReadSoFar {
  /** The page furthest on. Who reads and looks back comes to it again, and only what follows it is new. */
  readonly furthest: Locator;
  /** The active time that page had when it was left for a look back. */
  readonly furthestMs: number;
  readonly cameBy: CameBy;
  /** Where the pages begin that were not judged yet, and the active time on those of them that were left. */
  readonly unjudged: { readonly from: Locator; readonly ms: number };
  /** Up to here it is settled which chapters were read. It stays behind for as long as nobody can tell. */
  readonly settledTo: Locator;
}

/** Begins where a book was opened. */
export function readFrom(place: Locator): ReadSoFar {
  return beginAt(place, "opening");
}

/** Begins where a jump has led. */
export function jumpTo(place: Locator): ReadSoFar {
  return beginAt(place, "jump");
}

function beginAt(place: Locator, cameBy: CameBy): ReadSoFar {
  const unjudged = { from: place, ms: 0 };
  return { furthest: place, furthestMs: 0, cameBy, unjudged, settledTo: place };
}

/** One turn of the page. */
interface Turn {
  /** Where the page begins that was left. */
  readonly from: Locator;
  /** Where the page begins that is open now. */
  readonly to: Locator;
  /** Missing when the text could not be counted. */
  readonly outline: Outline | undefined;
  /** The active time on the page that was left. */
  readonly msOnPage: number;
}

/** Goes on after a turn. */
export function turnPage(read: ReadSoFar, turn: Turn): ReadSoFar {
  const { to, outline, msOnPage } = turn;
  const way = comparePlaces(to, read.furthest);
  if (way === 0) return read;
  if (way < 0) return lookBack(read, turn);
  const { from, ms } = read.unjudged;
  // The longer one and not the sum: after a look back of one page `msOnPage` holds the time before it too, after two not.
  const passed = ms + Math.max(msOnPage, read.furthestMs);
  if (!canTell(outline)) return moveOn(read, to, "unknown", { from, ms: passed });
  const words = countWordsBetween(outline, from, to);
  if (words < FEWEST_WORDS_TO_TELL) return moveOn(read, to, read.cameBy, { from, ms: passed });
  return moveOn(read, to, judge(read.cameBy, words, passed), { from: to, ms: 0 });
}

/** Whether the words of a book can tell a reader from somebody who skips: they were counted, and there are enough of them. */
function canTell(outline: Outline | undefined): boolean {
  return outline !== undefined && measureBook(outline).words >= FEWEST_WORDS_TO_TELL;
}

/** Says how the reader came here, by the words that were turned last and the active time on them. */
function judge(before: CameBy, words: number, ms: number): CameBy {
  if (canBeReadIn(words, ms)) return "reading";
  // Whoever closed the book at the end of a page turns it at once the next day.
  return before === "opening" ? "unknown" : "skipping";
}

function moveOn(
  { settledTo }: ReadSoFar,
  to: Locator,
  cameBy: CameBy,
  unjudged: ReadSoFar["unjudged"],
): ReadSoFar {
  const isSettled = cameBy === "reading" || cameBy === "skipping";
  return { furthest: to, furthestMs: 0, cameBy, unjudged, settledTo: isSettled ? to : settledTo };
}

/** Goes on after a turn to a page before the furthest one. */
function lookBack(read: ReadSoFar, { from, to, msOnPage }: Turn): ReadSoFar {
  // Nobody has read as far as the furthest page, so it is no page to come back to: after a look ahead the reading goes on here.
  if (read.cameBy === "jump" || read.cameBy === "skipping") return jumpTo(to);
  if (comparePlaces(from, read.furthest) !== 0) return read;
  return { ...read, furthestMs: Math.max(read.furthestMs, msOnPage) };
}

/** Tells whether a chapter that was read has ended, now that the turn between these two is judged. */
export function hasReadChapter(
  before: ReadSoFar,
  after: ReadSoFar,
  outline: Outline | undefined,
): boolean {
  return (
    after.cameBy === "reading" &&
    outline !== undefined &&
    endsChapter(outline, before.settledTo, after.furthest)
  );
}

/** What is known while the last page is open. */
interface LastPage {
  readonly outline: Outline | undefined;
  /** The active time on that page so far. */
  readonly msOnPage: number;
}

/**
 * Tells whether the book was read to its end, asked while its end is on the page.
 *
 * To come there by reading is enough. When nobody knows how the reader came there, as when the book was opened on its last
 * page, that page has to be open long enough to be read, and at least as long as {@link FEWEST_WORDS_TO_TELL} words take.
 */
export function hasReadToEnd(
  { cameBy, unjudged }: ReadSoFar,
  { outline, msOnPage }: LastPage,
): boolean {
  if (cameBy === "reading") return true;
  if (cameBy === "jump" || cameBy === "skipping") return false;
  const words = measureLeft(outline, unjudged.from)?.book.words ?? 0;
  return canBeReadIn(Math.max(words, FEWEST_WORDS_TO_TELL), unjudged.ms + msOnPage);
}
