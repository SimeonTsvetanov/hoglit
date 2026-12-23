// What lies over what, and on which page: the open screens go in, their pages and what covers them come out.
import { SCREEN_LAYERS, type ScreenLayer, type ScreenName } from "./feature.ts";
import type { OpenScreen } from "./open-screen.ts";

/** Where a screen stands: on one of two pages, on both, or on the only one there is. */
export type ScreenPage = "left" | "right" | "both" | "only";

/** A screen on its page. */
export interface ShownScreen extends OpenScreen {
  readonly page: ScreenPage;
  /** Higher screens stand on every page it uses: nobody can see it, press it or hear it read. */
  readonly isCovered: boolean;
}

/** The two sides of the open book (decision L15): the hedgehog's places left, everything else right. */
const PAGE_OF: Readonly<Record<ScreenLayer, Exclude<ScreenPage, "only">>> = {
  companion: "left",
  main: "right",
  full: "both",
  sheet: "right",
  alert: "right",
};

/** Reads the layer from the name of a screen. */
export function layerOf(name: ScreenName): ScreenLayer {
  return name.slice(0, name.indexOf(".")) as ScreenLayer; // because a name begins with its layer
}

/** Puts screens in the order of their layers, from bottom to top. Within a layer the later one stays on top. */
export function sortByLayer(screens: readonly OpenScreen[]): readonly OpenScreen[] {
  const heightOf = ({ name }: OpenScreen): number => SCREEN_LAYERS.indexOf(layerOf(name));
  return screens.toSorted((one, other) => heightOf(one) - heightOf(other));
}

/**
 * Gives each screen its page and says which ones are covered.
 *
 * On two pages a book gives its right one to a sheet, so that the text stays readable beside its contents.
 * An alert stands on one page and covers both: nothing else can be used before it is answered.
 *
 * @param screens - From bottom to top: the home screens, then the open ones as `sortByLayer` gives them.
 */
export function layOutScreens(
  screens: readonly OpenScreen[],
  pageCount: 1 | 2,
): readonly ShownScreen[] {
  const hasSheet = screens.some(({ name }) => layerOf(name) === "sheet");
  const pageOf = ({ name }: OpenScreen): ScreenPage => {
    if (pageCount === 1) return "only";
    const page = PAGE_OF[layerOf(name)];
    return page === "both" && hasSheet ? "left" : page;
  };
  return screens.map((screen, index) => {
    const page = pageOf(screen);
    const higher = screens.slice(index + 1);
    const taken = new Set(higher.map(pageOf));
    const isTaken = (one: ScreenPage): boolean => taken.has(one) || taken.has("both");
    const isCovered =
      higher.some(({ name }) => layerOf(name) === "alert") ||
      (page === "both" ? isTaken("left") && isTaken("right") : isTaken(page));
    return { ...screen, page, isCovered };
  });
}
