// How the frame of a screen learns which screen it is.
import { type Context, createContext, use } from "react";
import type { ScreenName } from "./feature.ts";

/** The screen that is being drawn. */
export interface CurrentScreen {
  readonly name: ScreenName;
  /** The id of the book it shows, when it was opened with one. */
  readonly bookId: string | undefined;
  /** Nothing lies over it: it is the one that Back and Escape close. */
  readonly isTop: boolean;
  /** Its heading, or the first button of an alert, gets the focus as soon as it is drawn. Of the screens that load at once, only one may take it. */
  readonly takesFocus: boolean;
}

/** Filled by `Layers` around every screen. */
export const CurrentScreenContext: Context<CurrentScreen | undefined> = createContext<
  CurrentScreen | undefined
>(undefined);

/** Returns the screen this component is part of. */
export function useCurrentScreen(): CurrentScreen {
  const current = use(CurrentScreenContext);
  if (current === undefined) {
    throw new Error(
      "A part of a screen was drawn outside <Layers>, which tells it its name. Name its component in the slots of a module " +
        "and open it with openScreen.",
    );
  }
  return current;
}

/**
 * Returns the id of the book that this screen shows. It stands in the address, so a reload keeps it.
 *
 * It is `undefined` when the screen was opened without one, as a hand-written address can do. A screen that shows nothing but
 * a book then has to say so, as it does for a book that does not open.
 *
 * @example
 * openScreen("full.reader", { bookId }); // on the shelf
 * const bookId = useBookId(); // in the reader
 */
export function useBookId(): string | undefined {
  return useCurrentScreen().bookId;
}
