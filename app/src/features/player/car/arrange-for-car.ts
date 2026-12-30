// Which recordings a car offers, and in which order: the last one on top, as on the shelf.
import type { Edition, Stored } from "@app/core/contracts";
import { type Book, shelfByLastUse } from "@app/core/library";
import type { Place } from "@app/core/locator";

/** A driver looks at a list for a moment only, so it is short. Every other recording can be asked for by its name. */
const MOST_BOOKS = 20;

/** The recordings that are on the shelf. */
export interface CarBooks {
  /** Begun and not finished. */
  readonly started: readonly Stored<Book>[];
  /** All of them, those that are finished at the end. */
  readonly all: readonly Stored<Book>[];
}

/** Puts them in order. */
export function arrangeForCar(records: {
  readonly books: readonly Stored<Book>[];
  readonly editions: readonly Stored<Edition>[];
  readonly places: readonly Stored<Place>[];
}): CarBooks {
  const recorded = new Set(
    records.editions.filter(({ recording }) => recording !== undefined).map(({ id }) => id),
  );
  const movedAt = new Map(records.places.map((place) => [place.id, place.movedAt]));
  const books = records.books.filter(({ id }) => recorded.has(id));
  const inOrder = shelfByLastUse(books, ({ id }) => movedAt.get(id));
  const open = inOrder.filter(({ isFinished }) => !isFinished);
  return {
    started: open.filter(({ id }) => movedAt.has(id)),
    all: [...open, ...inOrder.filter(({ isFinished }) => isFinished)],
  };
}

/** Cuts a list to what a driver can take in. */
export const shorten = <Item>(list: readonly Item[]): readonly Item[] => list.slice(0, MOST_BOOKS);
