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

/** The two sides of a hinge (decision L15): the hedgehog's places left, everything else right. */
const PAGE_OF: Readonly<Record<ScreenLayer, Exclude<ScreenPage, "only">>> = {
  companion: "left",
  main: "right",
  full: "both",
  sheet: "right",
  alert: "right",
};

/** The one screen with a text that has to stay readable beside a sheet. */
const TEXT: ScreenName = "full.reader";

const OTHER_SIDE = { left: "right", right: "left", both: "both" } as const;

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
 * In a window that no hinge divides, every screen fills it, one over the other, as on a phone. Only a text gives its right page
 * to a sheet, so that it stays readable beside its contents.
 *
 * Where a hinge divides it, the hedgehog's places stand on one side and all else on the other. An alert stands on one page and
 * covers both: nothing else can be used before it is answered.
 *
 * @param screens - From bottom to top: the home screens, then the open ones as `sortByLayer` gives them.
 * @param isSwapped - Whether the reader has changed the two sides.
 * @param isWhole - Whether no hinge divides the window.
 */
export function layOutScreens(
  screens: readonly OpenScreen[],
  pageCount: 1 | 2,
  isSwapped = false,
  isWhole = false,
): readonly ShownScreen[] {
  const hasSheet = screens.some(({ name }) => layerOf(name) === "sheet");
  const hasSheetInTheMiddle = isWhole && !screens.some(({ name }) => name === TEXT);
  const isBesideTheOther = (name: ScreenName): boolean =>
    !hasSheetInTheMiddle && (layerOf(name) === "sheet" || (name === TEXT && hasSheet));
  const pageOf = ({ name }: OpenScreen): ScreenPage => {
    if (pageCount === 1) return "only";
    if (isWhole && !isBesideTheOther(name)) return "both";
    const layer = layerOf(name);
    const page = PAGE_OF[layer];
    const side = page === "both" && hasSheet && !hasSheetInTheMiddle ? "left" : page;
    return isSwapped ? OTHER_SIDE[side] : side;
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

/** Says on which page the notes above the screens stand: on that of the sheets, or over the whole window. */
export function pageOfNotes(pageCount: 1 | 2, isSwapped: boolean, isWhole: boolean): ScreenPage {
  if (pageCount === 1) return "only";
  if (isWhole) return "both";
  return isSwapped ? "left" : "right";
}
