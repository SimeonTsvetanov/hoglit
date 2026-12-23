// The list of open screens. The address names them from bottom to top, `#main.settings/sheet.contents`, so that a reload
// and a link work, and the browser's history closes them one by one (history-entries.ts).
import { createSubscribers } from "@app/core/contracts";
import { isScreenName, type ScreenName } from "./feature.ts";
import { createHistoryEntries, type HistoryWindow } from "./history-entries.ts";

/** The screens the reader has opened and not closed. */
export interface OpenScreens {
  /** From bottom to top, without the home screens below them. */
  readonly names: readonly ScreenName[];
  /** The one opened last. It can be closed by now. */
  readonly newest: ScreenName | undefined;
}

/** The open screens of one page. */
export interface ScreenHistory {
  /** The same object until something opens or closes, as React's `useSyncExternalStore` asks. */
  readonly current: () => OpenScreens;
  /** Calls back after something has opened or closed. Returns the function that ends it. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** Opens a screen. One that is open already comes to the top of its layer. */
  readonly open: (name: ScreenName) => void;
  /** Closes a screen, wherever it lies. */
  readonly close: (name: ScreenName) => void;
  /** Asks `tidy` again, because its answer has changed: what may no longer be open is closed. */
  readonly tidyUp: () => void;
}

/** What a history starts with. */
interface ScreenHistoryOptions {
  readonly browser: HistoryWindow;
  /** The screens to begin with. */
  readonly first: readonly ScreenName[];
  /** Leaves out what cannot be open and puts the rest in order, from bottom to top. */
  readonly tidy: (names: readonly ScreenName[]) => readonly ScreenName[];
}

/** Returns the screens that an address names. What is not the name of a screen is left out. */
export function namesInAddress(hash: string): readonly ScreenName[] {
  return hash.slice(1).split("/").filter(isScreenName);
}

/** Opens the first screens and follows the Back and Forward of the browser from then on. */
export function createScreenHistory({ browser, first, tidy }: ScreenHistoryOptions): ScreenHistory {
  const subscribers = createSubscribers((cause) => {
    console.error(
      "A function given to the subscribe of the open screens failed when one opened or closed. " +
        "The cause follows; repair that function.",
      cause,
    );
  });
  let shown: OpenScreens = { names: [], newest: undefined };

  const begun = tidy(first);
  const entries = createHistoryEntries({
    browser,
    begun: begun.length,
    countScreens: (hash) => namesInAddress(hash).length,
    onTravel: (kept) => {
      const { hash } = browser.location;
      show(kept === undefined ? namesInAddress(hash) : shown.names.slice(0, kept));
    },
  });

  /** @param opened - The screen the reader asked for; without it, the uppermost new one is the newest. */
  function show(asked: readonly ScreenName[], opened?: ScreenName): void {
    const names = tidy(asked);
    const added = opened ?? names.findLast((name) => !shown.names.includes(name));
    const newest = added ?? shown.newest;
    const isSame = newest === shown.newest && names.join("/") === shown.names.join("/");
    if (!isSame) shown = { names, newest };
    // Also when nothing has changed: the reader may have gone to an entry whose address says something else.
    entries.follow(names);
    if (!isSame) subscribers.callAll();
  }
  const without = (name: ScreenName): readonly ScreenName[] =>
    shown.names.filter((one) => one !== name);

  show(begun);
  return {
    current: () => shown,
    subscribe: subscribers.add,
    open: (name) => {
      show([...without(name), name], name);
    },
    close: (name) => {
      show(without(name));
    },
    tidyUp: () => {
      show(shown.names);
    },
  };
}
