// Gives the browser's history one entry for each open screen, so that every Back has one to close. The address of an entry
// names the screens, its state says which books they show. What Back then does to the screens is decided in
// screen-history.ts.
import { createBackSteps, isStepBack, type StepEntry } from "./back-steps.ts";
import type { ScreenName } from "./feature.ts";
import { isBookId, type OpenScreen, readAddress, writeAddress } from "./open-screen.ts";

/** What this file uses of the browser. A test hands over a made-up one. */
export interface HistoryWindow {
  readonly location: Pick<Location, "hash" | "pathname" | "search">;
  readonly history: Pick<History, "state" | "go" | "pushState" | "replaceState">;
  readonly addEventListener: (
    type: "popstate",
    listener: (event: { readonly state: unknown }) => void,
  ) => void;
}

/** The id of the book that a screen shows, by the name of the screen. One that shows none is not in it. */
type Books = Readonly<Partial<Record<ScreenName, string>>>;

/** What we keep with an entry of the browser's history: its state, which a reload and a restored tab keep too. */
interface Entry extends StepEntry {
  /** How many screens its address names. */
  readonly depth: number;
  /** How many entries below it are ours. Going back further would leave the app. */
  readonly below: number;
  /** An address written by hand over open screens begins a new run: the entries below know nothing of its screens. */
  readonly run: number;
  /**
   * The books stand here and not in the address: the id of a book is the fingerprint of its file, so it tells whoever has
   * the same file what was read. A browser lists and shares addresses; it has no place where it would show a state.
   *
   * Missing when nobody has said which books: a hand or a link has made the entry, or an older version of the app.
   */
  readonly books?: Books | undefined;
}

const ENTRY_COUNTS = ["depth", "below", "run"] as const;

function isBooks(value: unknown): value is Books {
  if (typeof value !== "object" || value === null) return false;
  const ids: readonly unknown[] = Object.values(value);
  return ids.every((id) => typeof id === "string" && isBookId(id));
}

/** A count below zero is not ours. `align` would add an entry for each step up from there, thousands of them. */
function isCount(value: unknown): boolean {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Tells our entries from those that a hand or a link has made: they have no state, or another one. */
function isEntry(state: unknown): state is Entry {
  if (typeof state !== "object" || state === null) return false;
  const fields = new Map<string, unknown>(Object.entries(state));
  const [books, step] = [fields.get("books"), fields.get("step")];
  return (
    ENTRY_COUNTS.every((count) => isCount(fields.get(count))) &&
    (step === undefined || isCount(step)) &&
    (books === undefined || isBooks(books))
  );
}

function booksOf(screens: readonly OpenScreen[]): Books {
  return Object.fromEntries(
    screens.flatMap(({ name, bookId }) => (bookId === undefined ? [] : [[name, bookId]])),
  );
}

/** Returns the screens of the entry where the reader is: the address has their names, and the state their books. */
export function readScreens({
  location,
  history,
}: Pick<HistoryWindow, "location" | "history">): readonly OpenScreen[] {
  const named = readAddress(location.hash);
  const state: unknown = history.state;
  const books = isEntry(state) ? state.books : undefined;
  return books === undefined ? named : named.map(({ name }) => ({ name, bookId: books[name] }));
}

/**
 * Writes one entry for each screen over the one where the reader is, as if he had just opened them one after the other. Nothing
 * happens when the address names a screen already.
 */
export function layEntries(
  { location, history }: Pick<HistoryWindow, "location" | "history">,
  screens: readonly OpenScreen[],
): void {
  if (readAddress(location.hash).length > 0) return;
  history.replaceState({ depth: 0, below: 0, run: 1 } satisfies Entry, "");
  for (let depth = 1; depth <= screens.length; depth += 1) {
    const open = screens.slice(0, depth);
    const entry: Entry = { depth, below: depth, run: 1, books: booksOf(open) };
    history.pushState(entry, "", writeAddress(open));
  }
}

/** From which address to which one the reader went. */
interface Move {
  readonly from: string;
  readonly to: string;
}

/** Returns the entry for an address that did not come from us, loaded while `before` was the one in use. */
function adoptEntry(before: Entry, { from, to }: Move): Entry {
  // The same address once more, by a link or by Enter in the address bar: the reader has not moved, so this stays the entry
  // it was, with its books. Over the bare home screens the same hash is a "#" that a hand has added: a new entry.
  if (before.depth > 0 && to === from) return before;
  const depth = readAddress(to).length;
  // Over the bare home screens a written address is the same as an opened screen: closing it goes back to there. One that
  // names no screen has made an entry too, so it counts as a screen that is closed already. The books of `before` are left
  // out in both cases: the address has not said which ones it means.
  return before.depth === 0
    ? { depth: Math.max(depth, 1), below: before.below + 1, run: before.run }
    : { depth, below: 0, run: before.run + 1 };
}

/** What the history starts with. */
interface HistoryEntriesOptions {
  readonly browser: HistoryWindow;
  /** How many screens the page begins with. They share its first entry, so Back from there leaves the app. */
  readonly begun: number;
  /** Called after Back. `kept` says how many screens stay open, counted from the bottom. */
  readonly onBack: (kept: number) => void;
  /** Called when the reader has gone to another entry in any other way, with the screens of that one. */
  readonly onArrive: (screens: readonly OpenScreen[]) => void;
}

/** The history of one page. Its `follow` makes the history and the address agree with the open screens. */
export interface HistoryEntries {
  readonly follow: (screens: readonly OpenScreen[]) => void;
  /**
   * Adds an entry that shows the same screens. The next Back calls `onBack` instead of closing the top one. After a reload
   * nobody knows `onBack` any more, and that Back closes the screen.
   */
  readonly addStep: (onBack: () => void) => void;
  /** Takes the entry of the last step away again, without calling its `onBack`. Nothing happens when there is none. */
  readonly dropStep: () => void;
}

/** The entry of the history where the reader is. */
interface HeldEntry {
  readonly current: () => Entry;
  /** Writes an entry for the lowest of the open screens, as many as it counts. */
  readonly write: (
    how: "pushState" | "replaceState",
    next: Entry,
    open: readonly OpenScreen[],
  ) => void;
  /** Takes the entry that the browser has gone to. Returns the one before, and whether the new one was ours already. */
  readonly arrive: (state: unknown) => { readonly before: Entry; readonly isOurs: boolean };
}

/** Holds the entry of the page as it is now. */
function holdEntry({ history, location }: HistoryWindow, begun: number): HeldEntry {
  let entry: Entry = isEntry(history.state) ? history.state : { depth: begun, below: 0, run: 1 };
  history.replaceState(entry, ""); // so that we know it again when we come back to it
  /** The address of `entry`, because a popstate tells only the new one. */
  let address = location.hash;
  return {
    current: () => entry,
    write: (how, next, open) => {
      const screens = open.slice(0, next.depth);
      entry = { ...next, books: booksOf(screens) };
      // Without a screen the "#" goes too, so the path has to be written: an empty text would change nothing.
      const { pathname, search } = location;
      history[how](entry, "", writeAddress(screens) || pathname + search);
      address = location.hash;
    },
    arrive: (state) => {
      const before = entry;
      const isOurs = isEntry(state);
      entry = isOurs ? state : adoptEntry(before, { from: address, to: location.hash });
      address = location.hash;
      // An address can be written while our own `history.go` is on its way. Its answer must find one of our entries wherever
      // it lands, so this one is marked at once.
      if (!isOurs) history.replaceState(entry, "");
      return { before, isOurs };
    },
  };
}

/** Our own way back in the history. */
interface Trip {
  readonly isGoingBack: () => boolean;
  /** Goes back by so many entries. */
  readonly goBack: (count: number) => void;
  /** The browser has answered. */
  readonly end: () => void;
}

/** `history.go` acts later. Until then the history waits, and the open screens are ahead of it. */
function createTrip(history: HistoryWindow["history"]): Trip {
  let isGoingBack = false;
  return {
    isGoingBack: () => isGoingBack,
    goBack: (count) => {
      isGoingBack = true; // so the answer is known as our own
      history.go(-count);
    },
    end: () => {
      isGoingBack = false;
    },
  };
}

/** Takes over the history of the page, which after a reload still holds our entries. */
export function createHistoryEntries({
  browser,
  begun,
  onBack,
  onArrive,
}: HistoryEntriesOptions): HistoryEntries {
  const { current, write, arrive } = holdEntry(browser, begun);
  let open: readonly OpenScreen[] = [];
  const trip = createTrip(browser.history);
  const steps = createBackSteps<Entry>({
    current,
    ...trip,
    push: (next) => {
      write("pushState", next, open);
    },
    closeTop: () => {
      onBack(Math.max(0, current().depth - 1));
    },
  });

  /** Takes away the entries that are too many, or adds the ones that are missing. */
  function align(): void {
    if (trip.isGoingBack()) return;
    const [entry, depth] = [current(), open.length];
    const tooMany = Math.min(entry.depth - depth, entry.below);
    if (tooMany > 0) {
      trip.goBack(tooMany);
    } else if (entry.depth >= depth) {
      write("replaceState", { ...entry, depth }, open);
    } else {
      for (let added = 1; added <= depth - entry.depth; added += 1) {
        // The steps of the entry belong to the screen below, so they are left out.
        const { run, depth: from, below } = entry;
        write("pushState", { run, depth: from + added, below: below + added }, open);
      }
    }
  }

  browser.addEventListener("popstate", ({ state }) => {
    const { before, isOurs } = arrive(state);
    const isAnswer = isOurs && trip.isGoingBack(); // to our own `history.go`, and not a wish of the reader
    // Until the answer comes we go on waiting, whatever address was written in between.
    if (isOurs) trip.end();
    const entry = current();
    if (isAnswer) {
      align();
      steps.addWaiting();
    } else if (isOurs && isStepBack(before, entry)) {
      align();
      steps.takeBack();
    } else if (isOurs && entry.run === before.run && entry.depth < before.depth) {
      // Back counts, and does not read the entry: a screen below may have been closed or raised since it was written.
      onBack(entry.depth);
    } else {
      onArrive(readScreens(browser));
    }
  });

  return {
    follow: (screens) => {
      open = screens;
      align();
    },
    addStep: steps.add,
    dropStep: steps.drop,
  };
}
