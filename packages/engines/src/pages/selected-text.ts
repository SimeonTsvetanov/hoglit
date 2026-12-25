// What the reader selects in the frame: told once the hand rests, and told again when nothing is selected any more.

/** The selection in the frame of the pages. */
export interface SelectionFollower {
  /**
   * Answers whether a tap belongs to the selection: it has just made one, or it ends the one that was told. Then it means
   * nothing else, and the page does not turn.
   */
  readonly takesTap: () => boolean;
  /** Tells what was just selected by script (select-through-veil.ts): the frame there tells nothing of it. */
  readonly tellMade: () => void;
  /** Ends the selection. */
  readonly end: () => void;
}

/** How long a selection has to stand still before it is told: the handles of a phone are dragged in many small steps. */
const RESTS_MS = 150;

/** Tells whether some text is selected. */
export function hasSelection(frame: Document): boolean {
  return frame.getSelection()?.type === "Range";
}

/**
 * Follows the selection in a frame.
 *
 * @param around - The element around it. A press beside the text ends the selection like one in it.
 * @param onSelect - Gets a copy of the selected range, or `undefined` once for each selection that has ended.
 */
export function followSelection(
  frame: Document,
  around: HTMLElement,
  onSelect: (selected: Range | undefined) => void,
): SelectionFollower {
  let isTold = false;
  /** Whether the press that goes on, or the last one, has selected something. */
  let isMade = false;
  let isPressed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tell = (): void => {
    clearTimeout(timer);
    const selection = frame.getSelection();
    if (selection?.type === "Range") {
      isTold = true;
      onSelect(selection.getRangeAt(0).cloneRange());
    } else if (isTold) {
      isTold = false;
      onSelect(undefined);
    }
  };
  const tellSoon = (): void => {
    clearTimeout(timer);
    if (isPressed && hasSelection(frame)) isMade = true;
    if (!isPressed) timer = setTimeout(tell, RESTS_MS);
  };
  const press = (): void => {
    isPressed = true;
    isMade = false;
    clearTimeout(timer);
  };
  const release = (): void => {
    isPressed = false;
    tellSoon();
  };
  const end = (): void => {
    if (hasSelection(frame)) frame.getSelection()?.removeAllRanges();
    if (isTold) tell();
  };

  frame.addEventListener("selectionchange", tellSoon);
  for (const target of [frame, around]) {
    target.addEventListener("pointerdown", press);
    // A finger that holds a word long enough to select it is taken over by the browser, and ends with `pointercancel`.
    for (const type of ["pointerup", "pointercancel"]) target.addEventListener(type, release);
  }
  return {
    takesTap: () => {
      const isJustMade = isMade || (!isTold && hasSelection(frame));
      isMade = false;
      if (isJustMade || !isTold) return isJustMade;
      end();
      return true;
    },
    tellMade: () => {
      isMade = true;
      tell();
    },
    end,
  };
}
