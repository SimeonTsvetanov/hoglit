// Asks whether the books that the history brings back are on the shelf. The shell may not read the library, so a feature answers.
import type { Registry } from "../registry/index.ts";
import type { HasBook } from "./feature.ts";
import { NO_BOOK, type OpenScreen } from "./open-screen.ts";

/** Returns the ids of those books of the screens that are not on the shelf. It never fails. */
export type FindMissingBooks = (screens: readonly OpenScreen[]) => Promise<ReadonlySet<string>>;

/** Creates the function that asks the modules of this registry. Screens without a book ask nobody. */
export function createFindMissingBooks(registry: Registry): FindMissingBooks {
  return async (screens) => {
    const bookIds = new Set(screens.flatMap(({ bookId }) => bookId ?? []));
    const missing = await Promise.all(
      [...bookIds].map(async (bookId) => ((await isOnShelf(bookId, registry)) ? [] : [bookId])),
    );
    return new Set(missing.flat());
  };
}

/** Asks the first running module with the slot `app.has-book`. */
async function isOnShelf(bookId: string, registry: Registry): Promise<boolean> {
  // Nobody has named a book, so there is none to ask about. A module that cannot read its books would answer yes.
  if (bookId === NO_BOOK) return false;
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots["app.has-book"] : undefined;
    if (load === undefined) continue;
    try {
      const hasBook = (await load()) as HasBook; // because `Feature` has checked the slot
      return await hasBook(bookId, registry.contextOf(module.id));
    } catch (cause: unknown) {
      console.error(
        `${module.id} failed to say whether a book is on the shelf, so the screen of the book opens unasked. ` +
          'The cause follows; repair the function in its slot "app.has-book".',
        cause,
      );
      // The screen then says itself what is wrong, and nobody is told that a book is gone which is not.
      return true;
    }
  }
  console.error(
    "A screen shows a book, and no running module can say whether that is on the shelf, so it counts as missing. " +
      'Fill the slot "app.has-book" in the module that keeps the books.',
  );
  return false;
}
