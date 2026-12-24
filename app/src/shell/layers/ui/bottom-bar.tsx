// The place of the bar below the screens. They end above it (layers.css), so it never lies over a button or a text.
import { type CSSProperties, type ReactNode, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { BarPart } from "../bar.ts";
import { Part } from "./part.tsx";

interface BottomBarProps {
  readonly bar: BarPart;
  /** Where the page stands below which it lies. */
  readonly place: CSSProperties;
  /** Whether a book is open. The bar stays in the page then, so that its module hears of the book, but shows nothing. */
  readonly isHidden: boolean;
  /** Whether an alert lies over everything. */
  readonly isCovered: boolean;
  readonly returnFocus: () => void;
}

/** Draws the bar of the module that has one. `data-note` lets the guard of double taps know it. */
export function BottomBar({
  bar,
  place,
  isHidden,
  isCovered,
  returnFocus,
}: BottomBarProps): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const handOverFocus = useEffectEvent(() => {
    if (ref.current?.contains(document.activeElement)) returnFocus();
  });
  // As in a note: the button that has put the bar away goes with it, and the focus has to go on from the screen.
  useLayoutEffect(
    () => () => {
      handOverFocus();
    },
    [],
  );
  return (
    <div
      ref={ref}
      className="layers-bar"
      data-note=""
      style={place}
      hidden={isHidden}
      inert={isCovered}
    >
      <Part {...bar} whileLoading={null} />
    </div>
  );
}
