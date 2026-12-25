// What a reader says about a book by hand: begin it anew, go back to where it was, finished or not.
import type { Failure, Locator, ModuleContext, Result } from "@app/core/contracts";
import { BOOK, EDITION } from "@app/core/library";
import { comparePlaces, PLACE } from "@app/core/locator";
import { SESSION } from "@app/core/sessions";
import { saveChoice, storagePort } from "@app/platform/storage";
import { percentAt, type ShelfBook } from "./arrange-shelf.ts";
import { tellShelves } from "./shelf-store.ts";

/** The farthest place that somebody has come to in a book. */
export interface ReachedPlace {
  readonly locator: Locator;
  /** From 1 to 99. */
  readonly percent: number;
  /** Whether the place of now lies before it, by a per cent at least. */
  readonly isFarther: boolean;
}

/** The first letter, or the first second. The words around it are those of no page, so the numbers alone lead there. */
const START: Locator = {
  chapter: 0,
  charactersBefore: 0,
  countingRule: 1,
  around: { before: "", after: "" },
  progress: 0,
};

/** A book whose place is moved. */
type MovedBook = Pick<ShelfBook, "id" | "medium">;

/** Puts the place of a book at its beginning. Where the reader was stays in the sessions: {@link findReached} finds it. */
export const goToStart = (context: ModuleContext, book: MovedBook): Promise<Result<void>> =>
  movePlace(context, book, START);

/** Moves the place of a book. The reading screens do the same with each page; here nobody has read, so no session comes. */
export async function movePlace(
  { bodyOf, send }: ModuleContext,
  { id: bookId, medium }: MovedBook,
  locator: Locator,
): Promise<Result<void>> {
  // Before the writing: a recording that is open keeps where it stands once more when it is closed.
  if (medium === "audio") await closeRecording(bookId);
  // A book has the id of the edition it began with, and a place that of its edition.
  const saved = await saveChoice(bodyOf(storagePort), {
    kind: PLACE,
    id: bookId,
    fields: () => ({ locator, movedAt: Date.now() }),
  });
  if (!saved.ok) return saved;
  send("position.changed", { editionId: bookId });
  return { ok: true, value: undefined };
}

/** Closes the recording of a book, if it is open. Loaded only here, because the shelf has to come without the player. */
async function closeRecording(bookId: string): Promise<void> {
  // What cannot be loaded has not been loaded before either, so nothing is open.
  const player = await import("@app/engines/player").catch(() => undefined);
  if (player?.openSound.current()?.about.bookId === bookId) player.openSound.replace();
}

/**
 * Finds the farthest place at which a session has ended, so that "From the start" loses nothing. `undefined` when there is
 * none as far as the place of now: the text was never counted, or the reading history is deleted.
 */
export async function findReached(
  { bodyOf }: ModuleContext,
  bookId: string,
): Promise<ReachedPlace | undefined> {
  const storage = bodyOf(storagePort);
  const [edition, place, sessions] = await Promise.all([
    storage.read(EDITION, bookId),
    storage.read(PLACE, bookId),
    storage.list(SESSION),
  ]);
  if (!edition.ok || !place.ok || !sessions.ok) return undefined;
  if (edition.value === undefined || place.value === undefined) return undefined;
  const [locator] = sessions.value.records
    .filter(({ editionId }) => editionId === bookId)
    .map(({ to }) => to)
    .toSorted((one, other) => comparePlaces(other, one));
  if (locator === undefined) return undefined;
  const percent = percentAt(edition.value, locator);
  const now = percentAt(edition.value, place.value.locator);
  return percent !== undefined && now !== undefined && percent >= now
    ? { locator, percent, isFarther: percent > now }
    : undefined;
}

/**
 * Marks a book as finished, or takes that back. Finished is the event that the reading screens send at the end of a book, so
 * its day and the number of finished books come along. Taken back, only the book itself changes: a fact stays a fact.
 *
 * @returns Why it could not be taken back.
 */
export async function markFinished(
  { bodyOf, send }: ModuleContext,
  bookId: string,
  isFinished: boolean,
): Promise<Failure | undefined> {
  if (isFinished) {
    send("book.finished", { bookId });
    return undefined;
  }
  const storage = bodyOf(storagePort);
  const known = await storage.read(BOOK, bookId);
  if (!known.ok) return known.error;
  const book = known.value;
  if (book === undefined) return undefined; // because another window has deleted it, and there is nothing left to mark
  const kept = await storage.change(BOOK, bookId, (now = book) => ({ ...now, isFinished: false }));
  if (!kept.ok) return kept.error;
  await tellShelves((shelf) => shelf.reload());
  return undefined;
}
