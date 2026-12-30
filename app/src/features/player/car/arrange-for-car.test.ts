import type { Edition, Stored } from "@app/core/contracts";
import type { Book } from "@app/core/library";
import type { Place } from "@app/core/locator";
import { expect, it } from "vitest";
import { arrangeForCar, shorten } from "./arrange-for-car.ts";

const book = (id: string, addedAt: number, rest: Partial<Book> = {}): Stored<Book> => ({
  id,
  version: 1,
  title: id,
  authors: [],
  addedAt,
  isOnShelf: true,
  isFinished: false,
  ...rest,
});
// because nothing else of the two is asked for
const edition = (id: string, recording?: object): Stored<Edition> =>
  ({ id, bookId: id, recording }) as unknown as Stored<Edition>;
const place = (id: string, movedAt: number): Stored<Place> =>
  ({ id, movedAt }) as unknown as Stored<Place>;
const idsOf = (books: readonly { readonly id: string }[]): readonly string[] =>
  books.map(({ id }) => id);

it("offers recordings only, the last one first and the finished ones at the end", () => {
  const { started, all } = arrangeForCar({
    books: [
      book("text", 9),
      book("new", 5),
      book("older", 1),
      book("last", 2),
      book("done", 3, { isFinished: true }),
      book("gone", 4, { isOnShelf: false }),
    ],
    editions: [
      edition("text"),
      ...["new", "older", "last", "done", "gone"].map((id) => edition(id, {})),
    ],
    places: [place("older", 6), place("last", 7), place("done", 8), place("gone", 9)],
  });
  expect(idsOf(started)).toEqual(["last", "older"]);
  expect(idsOf(all)).toEqual(["last", "older", "new", "done"]);
});

it("keeps a list short enough for a driver", () => {
  expect(shorten(Array.from({ length: 50 }, (_, index) => index))).toHaveLength(20);
});
