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
  /** Whether the window has two pages just now, wherever this screen stands. */
  readonly hasTwoPages: boolean;
  /** Whether the hedgehog's places have a page of their own beside the shelf. */
  readonly hasLeftHome: boolean;
  /** Missing on a screen that has one page. */
  readonly spread?: Spread | undefined;
}

/** The two pages of a screen that has both, in CSS pixels. */
export interface Spread {
  /** How wide the left one is. */
  readonly left: number;
  /** How much lies between them: a hinge, or nothing. */
  readonly between: number;
  readonly right: number;
  /** Whether something parts them, be it only a crease that is 0 wide. */
  readonly hasHinge: boolean;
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
 * Returns the id of the book that this screen shows. The history of the browser keeps it, so a reload does too. It never
 * stands in the address: do not put it there, nor into a title or the console.
 *
 * It is `undefined` when the screen was opened without one. A hand-written address does that too, but not with a screen of
 * the layer `full`: that one does not open. A screen that shows nothing but a book then has to say so, as it does for a book
 * that does not open.
 *
 * @example
 * openScreen("full.reader", { bookId }); // on the shelf
 * const bookId = useBookId(); // in the reader
 */
export function useBookId(): string | undefined {
  return useCurrentScreen().bookId;
}

/**
 * Returns how the two pages of this screen stand, or nothing when it has only one: on a phone, and beside a sheet. Only a text
 * asks: any other screen fills them as one, and gets both only where nothing lies between them.
 */
export function useSpread(): Spread | undefined {
  return useCurrentScreen().spread;
}

/** Tells whether nothing lies over this screen: neither a sheet, beside it or above, nor an alert. */
export function useIsTop(): boolean {
  return useCurrentScreen().isTop;
}

/** Tells whether the window has two pages just now, wherever this screen stands. */
export function useHasTwoPages(): boolean {
  return useCurrentScreen().hasTwoPages;
}

/** Tells whether the hedgehog's places stand beside the others, on the left of a hinge. Else they lie over the shelf, as on a phone. */
export function useHasLeftHome(): boolean {
  return useCurrentScreen().hasLeftHome;
}
