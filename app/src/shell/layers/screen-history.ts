// The list of open screens. The address names them from bottom to top (open-screen.ts), so that a reload and a link work.
// The browser's history closes them one by one and remembers their books (history-entries.ts).
import { createSubscribers } from "@app/core/contracts";
import type { HeldBackScreen, ScreenName } from "./feature.ts";
import {
  createHistoryEntries,
  type HistoryEntries,
  type HistoryWindow,
} from "./history-entries.ts";
import type { FindMissingBooks } from "./missing-books.ts";
import { keyOf, NO_BOOK, type OpenScreen, withoutBooks } from "./open-screen.ts";

/** The screens the reader has opened and not closed. */
export interface OpenScreens {
  /** From bottom to top, each once, without the home screens below them. */
  readonly screens: readonly OpenScreen[];
  /** The one opened last. It can be closed by now. */
  readonly newest: ScreenName | undefined;
  /** A screen did not open, because its book is not on the shelf. The reader is told until something opens or closes. */
  readonly isBookMissing: boolean;
  /** The screen that the app has not opened by itself. The reader is told as long. */
  readonly heldBack: HeldBackScreen | undefined;
}

/** The open screens of one page. */
export interface ScreenHistory extends Pick<HistoryEntries, "addStep" | "dropStep"> {
  /** The same object until something opens or closes, as React's `useSyncExternalStore` asks. */
  readonly current: () => OpenScreens;
  /** Calls back after something has opened or closed. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** Opens a screen. One that is open already comes to the top of its layer and shows the book it is given now, or none. */
  readonly open: (name: ScreenName, bookId?: string) => void;
  /** Closes a screen, wherever it lies. */
  readonly close: (name: ScreenName) => void;
  /** Takes away the note about a book that did not open. */
  readonly closeNote: () => void;
  /** Asks `tidy` again, because its answer has changed: what may no longer be open is closed. */
  readonly tidyUp: () => void;
}

/** What a history starts with. */
interface ScreenHistoryOptions {
  readonly browser: HistoryWindow;
  /** The screens to begin with. */
  readonly first: readonly OpenScreen[];
  /** Whether a screen is missing among them because its book is not on the shelf. */
  readonly isBookMissing: boolean;
  /** The screen that stays closed, and that the reader is told of. */
  readonly heldBack: HeldBackScreen | undefined;
  /** Leaves out what cannot be open and puts the rest in order, from bottom to top. */
  readonly tidy: (screens: readonly OpenScreen[]) => readonly OpenScreen[];
  readonly findMissingBooks: FindMissingBooks;
}

/** Says more about a change of the open screens. */
interface Change {
  /** The screen the reader asked for. Without it, the uppermost new one is the newest. */
  readonly opened?: ScreenName;
  readonly isBookMissing?: boolean;
  readonly heldBack?: HeldBackScreen | undefined;
}

const NOTHING_OPEN: OpenScreens = {
  screens: [],
  newest: undefined,
  isBookMissing: false,
  heldBack: undefined,
};

/** Returns what is open after a change, or the same object when nothing opens, closes or shows another book. */
function nextOf(
  before: OpenScreens,
  screens: readonly OpenScreen[],
  { opened, isBookMissing = false, heldBack }: Change,
): OpenScreens {
  const known = before.screens.map(keyOf);
  const added = opened ?? screens.findLast((screen) => !known.includes(keyOf(screen)))?.name;
  const newest = added ?? before.newest;
  const isSame =
    newest === before.newest &&
    isBookMissing === before.isBookMissing &&
    heldBack === before.heldBack &&
    screens.map(keyOf).join("/") === known.join("/");
  return isSame ? before : { screens, newest, isBookMissing, heldBack };
}

function reportSubscriber(cause: unknown): void {
  console.error(
    "A function given to the subscribe of the open screens failed when one opened or closed. " +
      "The cause follows; repair that function.",
    cause,
  );
}

/** Opens the first screens and follows the Back and Forward of the browser from then on. */
export function createScreenHistory({
  browser,
  first,
  tidy,
  findMissingBooks,
  ...toldAtFirst
}: ScreenHistoryOptions): ScreenHistory {
  const subscribers = createSubscribers(reportSubscriber);
  let shown = NOTHING_OPEN;
  /** The books that `open` was given, in this order. */
  const openedBooks: string[] = [];

  const begun = tidy(first);
  const { follow, ...steps } = createHistoryEntries({
    browser,
    begun: begun.length,
    onBack: (kept) => {
      show(shown.screens.slice(0, kept));
    },
    onArrive: (screens) => {
      const tidied = tidy(screens);
      // That nobody has named a book is known without asking, so its screen is never drawn.
      const named = withoutBooks(tidied, new Set([NO_BOOK]));
      show(named, { isBookMissing: named.length < tidied.length });
      void closeMissingBooks();
    },
  });

  function show(asked: readonly OpenScreen[], change: Change = {}): void {
    const next = nextOf(shown, tidy(asked), change);
    const isSame = next === shown;
    shown = next;
    // Also when nothing has changed: the reader may have gone to an entry that says something else.
    follow(next.screens);
    if (!isSame) subscribers.callAll();
  }

  /**
   * The screens of an entry open at once, and close again when the answer is that their book is not there. To wait for it
   * first would hold up every Forward, and Back and Close would meet screens that are neither open nor closed.
   */
  async function closeMissingBooks(): Promise<void> {
    const openedBefore = openedBooks.length;
    const missing = await findMissingBooks(shown.screens);
    // Whoever has called `open` in the meantime had the book in hand, so this answer is too old for it.
    const inHand = new Set(openedBooks.slice(openedBefore));
    const gone = new Set([...missing].filter((bookId) => !inHand.has(bookId)));
    // `shown` is read a second time, after the wait: the reader may have opened or closed something.
    const left = withoutBooks(shown.screens, gone);
    if (left.length < shown.screens.length) show(left, { isBookMissing: true });
  }

  const without = (name: ScreenName) => shown.screens.filter((screen) => screen.name !== name);

  show(begun, toldAtFirst);
  return {
    current: () => shown,
    subscribe: subscribers.add,
    open: (name, bookId) => {
      if (bookId !== undefined) openedBooks.push(bookId);
      show([...without(name), { name, bookId }], { opened: name });
    },
    close: (name) => {
      show(without(name));
    },
    ...steps,
    closeNote: () => {
      show(shown.screens);
    },
    // With its notes, which only a screen that opens or closes takes away.
    tidyUp: () => {
      show(shown.screens, shown);
    },
  };
}
