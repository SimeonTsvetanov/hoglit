// What the reader selects in the frame, with a finger (held-words.ts) or with the mouse, which the browser follows: told once
// the hand rests, and told again when nothing is selected any more.
import type { HeldWords } from "./held-words.ts";

/** The selection in the frame of the pages. */
export interface SelectionFollower {
  /**
   * Answers whether a tap belongs to the selection: it has just made one, or it ends the one that was told. Then it means
   * nothing else, and the page does not turn.
   */
  readonly takesTap: () => boolean;
  /** Tells whether some text is selected. */
  readonly has: () => boolean;
  /** Hears that a finger begins to change what is selected. Until it rests, nothing is told as selected. */
  readonly startMaking: () => void;
  /** Tells what was just selected by script: the frame tells nothing of it. */
  readonly tellMade: () => void;
  /** Ends the selection. */
  readonly end: () => void;
}

/** How long a selection has to stand still before it is told: the handles of a phone are dragged in many small steps. */
const RESTS_MS = 150;

/**
 * Follows the selection in a frame.
 *
 * @param around - The element around it. A press beside the text ends the selection like one in it.
 * @param held - What a finger has selected, where that is ours to do.
 * @param onSelect - Gets a copy of the selected range, or `undefined` once for each selection that has ended.
 */
export function followSelection(
  frame: Document,
  around: HTMLElement,
  held: () => HeldWords | undefined,
  onSelect: (selected: Range | undefined) => void,
): SelectionFollower {
  /** Whether the press that goes on, or the last one, has selected something. */
  let isMade = false;
  const byBrowser = (): Range | undefined => {
    const selection = frame.getSelection();
    return selection?.type === "Range" ? selection.getRangeAt(0).cloneRange() : undefined;
  };
  const selected = (): Range | undefined => byBrowser() ?? held()?.range();
  const teller = createTeller(selected, onSelect);
  followPress(frame, around, {
    onPress: () => {
      isMade = false;
      teller.wait();
    },
    onChange: (isPressed) => {
      if (byBrowser() !== undefined) {
        held()?.end(); // the mouse has selected something else
        if (isPressed) isMade = true;
      }
      if (isPressed) teller.wait();
      else teller.tellSoon();
    },
  });
  const end = (): void => {
    held()?.end();
    if (byBrowser() !== undefined) frame.getSelection()?.removeAllRanges();
    teller.tell();
  };
  return {
    takesTap: () => {
      const isJustMade = isMade || (!teller.isTold() && selected() !== undefined);
      isMade = false;
      if (isJustMade || !teller.isTold()) return isJustMade;
      end();
      return true;
    },
    has: () => selected() !== undefined,
    startMaking: () => {
      isMade = true;
      teller.takeBack();
    },
    tellMade: () => {
      isMade = true;
      teller.tell();
    },
    end,
  };
}

/** Hears the hand and the browser, in the frame and around it. */
function followPress(
  frame: Document,
  around: HTMLElement,
  hears: {
    readonly onPress: () => void;
    /** Something else may be selected now. Gets whether the hand is still down. */
    readonly onChange: (isPressed: boolean) => void;
  },
): void {
  let isPressed = false;
  const press = (): void => {
    isPressed = true;
    hears.onPress();
  };
  const release = (): void => {
    isPressed = false;
    hears.onChange(isPressed);
  };
  frame.addEventListener("selectionchange", () => {
    hears.onChange(isPressed);
  });
  for (const target of [frame, around]) {
    target.addEventListener("pointerdown", press);
    // A finger that the browser takes over ends with `pointercancel`.
    for (const type of ["pointerup", "pointercancel"]) target.addEventListener(type, release);
  }
}

/** Tells each selection once. */
interface Teller {
  readonly isTold: () => boolean;
  readonly tell: () => void;
  /** Tells it when it has stood still for a moment. */
  readonly tellSoon: () => void;
  /** Does not tell what `tellSoon` was about to. */
  readonly wait: () => void;
  /** Says that nothing is selected any more, for as long as it changes. */
  readonly takeBack: () => void;
}

function createTeller(
  selected: () => Range | undefined,
  onSelect: (selected: Range | undefined) => void,
): Teller {
  let told: Range | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const say = (range: Range | undefined): void => {
    clearTimeout(timer);
    if (areSame(range, told)) return;
    told = range;
    onSelect(range);
  };
  const tell = (): void => {
    say(selected());
  };
  return {
    isTold: () => told !== undefined,
    tell,
    tellSoon: () => {
      clearTimeout(timer);
      timer = setTimeout(tell, RESTS_MS);
    },
    wait: () => {
      clearTimeout(timer);
    },
    takeBack: () => {
      say(undefined);
    },
  };
}

function areSame(one: Range | undefined, other: Range | undefined): boolean {
  if (one === undefined || other === undefined) return one === other;
  return (
    one.startContainer === other.startContainer &&
    one.startOffset === other.startOffset &&
    one.endContainer === other.endContainer &&
    one.endOffset === other.endOffset
  );
}
