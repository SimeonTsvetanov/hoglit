// How the frame of a screen learns which screen it is.
import { type Context, createContext, use } from "react";
import type { ScreenName } from "./feature.ts";

/** The screen that is being drawn. */
export interface CurrentScreen {
  readonly name: ScreenName;
  /** Nothing lies over it: it is the one that Back and Escape close. */
  readonly isTop: boolean;
  /** Its heading gets the focus as soon as it is drawn. Of the screens that load at once, only one may take it. */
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
      "A <Screen> was drawn outside <Layers>, which tells it its name. Name its component in the slots of a module " +
        "and open it with openScreen.",
    );
  }
  return current;
}
