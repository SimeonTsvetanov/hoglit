// Gives the browser's history one entry for each open screen, so that every Back has one to close. The address of an entry
// names the screens, its state says which books they show. What Back then does to the screens is decided in
// screen-history.ts.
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
interface Entry {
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
  const books = fields.get("books");
  return (
    ENTRY_COUNTS.every((count) => isCount(fields.get(count))) &&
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
interface HistoryEntries {
  readonly follow: (screens: readonly OpenScreen[]) => void;
}

/** Takes over the history of the page, which after a reload still holds our entries. */
export function createHistoryEntries({
  browser,
  begun,
  onBack,
  onArrive,
}: HistoryEntriesOptions): HistoryEntries {
  const { history, location } = browser;
  let entry: Entry = isEntry(history.state) ? history.state : { depth: begun, below: 0, run: 1 };
  history.replaceState(entry, ""); // so that we know it again when we come back to it
  /** The address of `entry`, because a popstate tells only the new one. */
  let address = location.hash;
  let open: readonly OpenScreen[] = [];
  /** `history.go` acts later. Until then the history waits, and the open screens are ahead of it. */
  let isGoingBack = false;

  function write(how: "pushState" | "replaceState", next: Entry): void {
    const screens = open.slice(0, next.depth);
    entry = { ...next, books: booksOf(screens) };
    // Without a screen the "#" goes too, so the path has to be written: an empty text would change nothing.
    const { pathname, search } = location;
    history[how](entry, "", writeAddress(screens) || pathname + search);
    address = location.hash;
  }

  /** Takes away the entries that are too many, or adds the ones that are missing. */
  function align(): void {
    if (isGoingBack) return;
    const depth = open.length;
    const steps = Math.min(entry.depth - depth, entry.below);
    if (steps > 0) {
      isGoingBack = true;
      history.go(-steps);
    } else if (entry.depth >= depth) {
      write("replaceState", { ...entry, depth });
    } else {
      while (entry.depth < depth) {
        write("pushState", { ...entry, depth: entry.depth + 1, below: entry.below + 1 });
      }
    }
  }

  browser.addEventListener("popstate", ({ state }) => {
    const before = entry;
    const isOurs = isEntry(state);
    const isAnswer = isOurs && isGoingBack; // to our own `history.go`, and not a wish of the reader
    entry = isOurs ? state : adoptEntry(before, { from: address, to: location.hash });
    address = location.hash;
    if (isOurs) {
      isGoingBack = false;
    } else {
      // An address can be written while our own `history.go` is on its way. Its answer still comes, so we go on waiting;
      // and it must find one of our entries wherever it lands, so this one is marked at once.
      history.replaceState(entry, "");
    }
    if (isAnswer) {
      align();
      return;
    }
    const isBack = isOurs && entry.run === before.run && entry.depth < before.depth;
    // Back counts, and does not read the entry: a screen below may have been closed or raised since it was written.
    if (isBack) onBack(entry.depth);
    else onArrive(readScreens(browser));
  });

  return {
    follow: (screens) => {
      open = screens;
      align();
    },
  };
}
