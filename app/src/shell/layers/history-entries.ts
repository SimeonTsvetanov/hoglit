// Gives the browser's history one entry for each open screen, so that every Back has one to close, and the address the
// names of the screens. What Back then does to the screens is decided in screen-history.ts.
import type { ScreenName } from "./feature.ts";

/** What this file uses of the browser. A test hands over a made-up one. */
export interface HistoryWindow {
  readonly location: Pick<Location, "hash" | "pathname" | "search">;
  readonly history: Pick<History, "state" | "go" | "pushState" | "replaceState">;
  readonly addEventListener: (
    type: "popstate",
    listener: (event: { readonly state: unknown }) => void,
  ) => void;
}

/** What we keep with an entry of the browser's history. */
interface Entry {
  /** How many screens its address names. */
  readonly depth: number;
  /** How many entries below it are ours. Going back further would leave the app. */
  readonly below: number;
  /** An address written by hand over open screens begins a new run: the entries below know nothing of its screens. */
  readonly run: number;
}

const ENTRY_FIELDS = ["depth", "below", "run"] as const;

/** Tells our entries from those that a hand or a link has made: they have no state, or another one. */
function isEntry(state: unknown): state is Entry {
  if (typeof state !== "object" || state === null) return false;
  const fields = new Map<string, unknown>(Object.entries(state));
  return ENTRY_FIELDS.every((field) => Number.isSafeInteger(fields.get(field)));
}

/** Returns the entry for an address that did not come from us, written while `before` was the one in use. */
function adoptEntry(depth: number, before: Entry): Entry {
  // Over the bare home screens a written address is the same as an opened screen: closing it goes back to there. One that
  // names no screen has made an entry too, so it counts as a screen that is closed already.
  return before.depth === 0
    ? { ...before, depth: Math.max(depth, 1), below: before.below + 1 }
    : { depth, below: 0, run: before.run + 1 };
}

/** What the history starts with. */
interface HistoryEntriesOptions {
  readonly browser: HistoryWindow;
  /** How many screens the page begins with. They share its first entry, so Back from there leaves the app. */
  readonly begun: number;
  /** Returns how many screens an address names. */
  readonly countScreens: (hash: string) => number;
  /**
   * Called when the reader has moved through the history. After Back, `kept` says how many screens stay open, counted from
   * the bottom; it is `undefined` when the screens are the ones that the address names.
   */
  readonly onTravel: (kept: number | undefined) => void;
}

/** The history of one page. Its `follow` makes the history and the address agree with the open screens. */
interface HistoryEntries {
  readonly follow: (names: readonly ScreenName[]) => void;
}

/** Takes over the history of the page, which after a reload still holds our entries. */
export function createHistoryEntries({
  browser,
  begun,
  countScreens,
  onTravel,
}: HistoryEntriesOptions): HistoryEntries {
  const { history, location } = browser;
  const countHere = (): number => countScreens(location.hash);
  let entry: Entry = isEntry(history.state) ? history.state : { depth: begun, below: 0, run: 1 };
  history.replaceState(entry, ""); // so that we know it again when we come back to it
  let open: readonly ScreenName[] = [];
  /** `history.go` acts later. Until then the history waits, and the open screens are ahead of it. */
  let isGoingBack = false;

  function write(how: "pushState" | "replaceState", next: Entry): void {
    entry = next;
    const names = open.slice(0, next.depth).join("/");
    // Without a screen the "#" goes too: an empty one would stay behind in the address.
    history[how](next, "", names === "" ? location.pathname + location.search : `#${names}`);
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
    entry = isOurs ? state : adoptEntry(countHere(), before);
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
    // Back counts, and does not read the address: a screen below may have been closed or raised since it was written.
    onTravel(isBack ? entry.depth : undefined);
  });

  return {
    follow: (names) => {
      open = names;
      align();
    },
  };
}
