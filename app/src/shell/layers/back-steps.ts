// The steps back inside the top screen, as to the page of a book from which a reader has jumped away. Each has an entry of its
// own in the browser's history (history-entries.ts), and here stands what it leads back to.

/** What a step needs to know of an entry of the history. */
export interface StepEntry {
  readonly depth: number;
  readonly below: number;
  readonly run: number;
  /** How many steps back inside the top screen lie below this entry. Missing: none. */
  readonly step?: number | undefined;
}

/** The steps of one page. */
interface BackSteps {
  /** Adds one, or keeps it until {@link BackSteps.addWaiting} while the history is on its way back. */
  readonly add: (onBack: () => void) => void;
  readonly addWaiting: () => void;
  /** Takes the step that a Back has asked for. */
  readonly goBack: () => void;
}

interface BackStepsOptions<Entry extends StepEntry> {
  /** The entry where the reader is. */
  readonly current: () => Entry;
  readonly isGoingBack: () => boolean;
  /** Adds an entry above the current one. */
  readonly push: (next: Entry) => void;
  /** Closes the top screen: after a reload nobody knows the way back any more. */
  readonly closeTop: () => void;
}

/** Tells whether a Back has led from one entry to another that shows the same screens, a step earlier. */
export function isStepBack(before: StepEntry, now: StepEntry): boolean {
  const isSameScreen = now.run === before.run && now.depth === before.depth;
  return isSameScreen && (now.step ?? 0) < (before.step ?? 0);
}

/** Creates the empty list. */
export function createBackSteps<Entry extends StepEntry>({
  current,
  isGoingBack,
  push,
  closeTop,
}: BackStepsOptions<Entry>): BackSteps {
  /** The first one stands for the entry with `step` 1. */
  const ways: (() => void)[] = [];
  let waiting: readonly (() => void)[] = [];

  function add(onBack: () => void): void {
    if (isGoingBack()) {
      waiting = [...waiting, onBack];
      return;
    }
    const entry = current();
    const step = entry.step ?? 0;
    ways.splice(step, Infinity, onBack);
    push({ ...entry, step: step + 1, below: entry.below + 1 });
  }

  return {
    add,
    addWaiting: () => {
      if (isGoingBack()) return;
      const added = waiting;
      waiting = [];
      for (const onBack of added) add(onBack);
    },
    goBack: () => {
      const goThere = ways[current().step ?? 0] ?? closeTop;
      goThere();
    },
  };
}
