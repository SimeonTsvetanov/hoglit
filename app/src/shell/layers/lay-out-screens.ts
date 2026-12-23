// What lies over what, and on which page: the open screens go in, their pages and what covers them come out.
import { SCREEN_LAYERS, type ScreenLayer, type ScreenName } from "./feature.ts";

/** Where a screen stands: on one of two pages, on both, or on the only one there is. */
export type ScreenPage = "left" | "right" | "both" | "only";

/** A screen on its page. */
export interface ShownScreen {
  readonly name: ScreenName;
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
};

function layerOf(name: ScreenName): ScreenLayer {
  return name.slice(0, name.indexOf(".")) as ScreenLayer; // because a name begins with its layer
}

/** Puts screens in the order of their layers, from bottom to top. Within a layer the later one stays on top. */
export function sortByLayer(names: readonly ScreenName[]): readonly ScreenName[] {
  return names.toSorted(
    (one, other) => SCREEN_LAYERS.indexOf(layerOf(one)) - SCREEN_LAYERS.indexOf(layerOf(other)),
  );
}

/**
 * Gives each screen its page and says which ones are covered.
 *
 * On two pages a book gives its right one to a sheet, so that the text stays readable beside its contents.
 *
 * @param names - From bottom to top: the home screens, then the open ones as `sortByLayer` gives them.
 */
export function layOutScreens(
  names: readonly ScreenName[],
  pageCount: 1 | 2,
): readonly ShownScreen[] {
  const hasSheet = names.some((name) => layerOf(name) === "sheet");
  const pageOf = (name: ScreenName): ScreenPage => {
    if (pageCount === 1) return "only";
    const page = PAGE_OF[layerOf(name)];
    return page === "both" && hasSheet ? "left" : page;
  };
  return names.map((name, index) => {
    const page = pageOf(name);
    const taken = new Set(names.slice(index + 1).map(pageOf));
    const isTaken = (one: ScreenPage): boolean => taken.has(one) || taken.has("both");
    const isCovered = page === "both" ? isTaken("left") && isTaken("right") : isTaken(page);
    return { name, page, isCovered };
  });
}
