// A book that the reader has removed. For six seconds it is only out of sight and "Undo" brings it back; nothing is written
// before they are over, so an app that ends meanwhile leaves the book whole.
import { createSubscribers, type Failure, type ModuleContext } from "@app/core/contracts";
import { useSyncExternalStore } from "react";
import { hideBook, tellShelves } from "./shelf-store.ts";
import type * as takeOff from "./take-off-shelf.ts";

/** Comes with the first removal, because the shelf is on the first screen. When it cannot come, the reader is told that the book stays. */
const loadTakeOff = (): Promise<typeof takeOff> => import("./take-off-shelf.ts");

/** A book that is about to go. */
interface LeavingBook {
  readonly bookId: string;
  readonly title: string;
}

/** What the shelf has to say about removed books. */
export interface RemovalView {
  /** The book that "Undo" brings back. */
  readonly undoable: LeavingBook | undefined;
  /** Why a book is still on the shelf. */
  readonly failure: Failure | undefined;
  /** How many removals are over. With each the books use less space. */
  readonly ended: number;
}

let view: RemovalView = { undoable: undefined, failure: undefined, ended: 0 };
/** Removes the undoable book for good. */
let removeForGood = (): Promise<void> => Promise.resolve();
/** The removals that are being written, one after another. Never rejects. */
let underWay = Promise.resolve();

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the removal failed. Repair it:", cause);
});

function show(change: Partial<RemovalView>): void {
  view = { ...view, ...change };
  subscribers.callAll();
}

/**
 * Takes a book out of sight and offers "Undo". A book that was removed just before goes for good now.
 *
 * @param context - The context of `feature.library`.
 * @param onLeave - Called while the book is still on the shelf, when it is about to go out of sight.
 */
export async function startRemoval(
  context: ModuleContext,
  book: LeavingBook,
  onLeave?: () => void,
): Promise<void> {
  void endRemoval();
  show({ failure: undefined });
  // Asked now and once more at the end: the reader should not hear only after six seconds that it cannot go.
  const failure = await tryTo(async () => (await loadTakeOff()).checkClosed(context, book.bookId));
  if (failure !== undefined) {
    show({ failure });
    return;
  }
  void endRemoval(); // once more: another book may have come here while this one was asked about
  removeForGood = async () => {
    const refused = await tryTo(async () =>
      (await loadTakeOff()).takeOffShelf(context, book.bookId),
    );
    await tellShelves((shelf) => shelf.reload());
    hideBook(book.bookId, false);
    show({ ended: view.ended + 1, ...(refused !== undefined && { failure: refused }) });
  };
  onLeave?.();
  hideBook(book.bookId, true);
  show({ undoable: book });
}

/** Puts the book back into sight. Returns its id, or `undefined` when its time was over. */
export function undoRemoval(): string | undefined {
  const { undoable } = view;
  if (undoable === undefined) return undefined;
  show({ undoable: undefined });
  hideBook(undoable.bookId, false);
  return undoable.bookId;
}

/**
 * Removes the undoable book for good, if there is one. Resolves when every removal is written: whoever adds books waits for
 * that, because the same file may be among them.
 */
export function endRemoval(): Promise<void> {
  if (view.undoable !== undefined) {
    show({ undoable: undefined });
    underWay = underWay.then(removeForGood);
  }
  return underWay;
}

/** Forgets why a book is still there. */
export function closeRemovalFailure(): void {
  show({ failure: undefined });
}

/** Returns what there is to say, and draws the component again when that changes. */
export function useRemoval(): RemovalView {
  return useSyncExternalStore(subscribers.add, () => view);
}

/** Returns why it did not work, and makes a failure of a mistake of ours as well: the book is still there then. */
async function tryTo(
  work: () => ReturnType<typeof takeOff.takeOffShelf>,
): Promise<Failure | undefined> {
  try {
    const done = await work();
    return done.ok ? undefined : done.error;
  } catch (cause: unknown) {
    console.error(
      "A book was not removed, and the reader is told so. The cause follows: a refusal of the storage has a code of its " +
        "own, so this is a mistake of ours.",
      cause,
    );
    return { code: "BOOK_NOT_REMOVED", cause };
  }
}
