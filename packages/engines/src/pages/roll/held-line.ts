// The line that the reader reads. Whatever gets another size above it, a picture that arrives or a chapter that is put there, it stays where
// it is in the window. Browsers do this too, but not in frames, and Safari not at all.
import type { RollPiece } from "./roll-piece.ts";
import type { RollScroller } from "./roll-scroller.ts";

/** A line on the roll: a letter, or a share of the height of a piece in which none is seen, such as one with a picture. */
export interface RollLine {
  readonly piece: RollPiece;
  readonly letter?: number | undefined;
  readonly share: number;
}

/** Returns how far a line is from the beginning of the roll. */
export function topOf({ piece: { box, standing }, letter, share }: RollLine): number {
  const letterBox = letter === undefined ? undefined : standing()?.boxOf(letter);
  return box.offsetTop + (letterBox?.top ?? share * box.offsetHeight);
}

/** Holds one line still. */
export interface HeldLine {
  readonly hold: (line: RollLine) => void;
  /** Holds what stands at the top of the window. */
  readonly holdTop: (pieces: readonly RollPiece[]) => void;
  /**
   * Does what gives anything another height, and puts the line back to where it was in the same breath. It has to be done in here: where a
   * roll gets shorter than the window is far, the browser moves the window at once, and forgets where it was.
   */
  readonly settle: (change?: () => void) => void;
  readonly letGo: () => void;
}

/** Holds nothing yet. */
export function createHeldLine(scroller: RollScroller): HeldLine {
  let held: { readonly line: RollLine; readonly top: number } | undefined;
  const hold = (line: RollLine): void => {
    held = { line, top: topOf(line) };
  };
  const settle: HeldLine["settle"] = (change) => {
    const seenFrom = scroller.top();
    change?.();
    if (held === undefined || scroller.size() === undefined) return;
    const { line, top: before } = held;
    const top = topOf(line);
    held = { line, top };
    if (top !== before || scroller.top() !== seenFrom) scroller.moveTo(seenFrom + top - before);
  };
  return {
    hold,
    settle,
    holdTop: (pieces) => {
      const height = scroller.size()?.height;
      if (height === undefined) return;
      settle();
      const line = scroller.top();
      const piece = pieces.findLast(({ box }) => box.offsetTop <= line) ?? pieces[0];
      if (piece === undefined) return;
      const inPiece = line - piece.box.offsetTop;
      const letter = piece.standing()?.firstBelow(inPiece);
      const box = letter === undefined ? undefined : piece.standing()?.boxOf(letter);
      const isInWindow = box !== undefined && box.top < inPiece + height;
      const share = inPiece / Math.max(1, piece.box.offsetHeight);
      hold({ piece, letter: isInWindow ? letter : undefined, share });
    },
    letGo: () => {
      held = undefined;
    },
  };
}
