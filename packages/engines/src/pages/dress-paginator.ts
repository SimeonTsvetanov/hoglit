// Tells the copied paginator how the pages look: its settings, the margins and the styles.
import type { PageDress, PagesOptions } from "@app/core/contracts";
import type { Paginator, PaginatorSection } from "../vendor/foliate-js/paginator.js";
import { ABOVE_AND_BELOW, roomFor } from "./page-margins.ts";
import { styleOfPages } from "./page-styles.ts";

/**
 * A chapter, as the paginator knows it. Two of them, because it shows one anew only under another number than before. It never
 * opens the address (change `empty-frame` of the copied engine), and "no" says that no turn leads from the one to the other.
 */
const SECTION: PaginatorSection = {
  load: () => Promise.resolve("the piece is put in by us"),
  linear: "no",
};

/** Tells the paginator how we want it, before it shows anything. */
export function setUp(
  paginator: Paginator,
  { host, dress }: Pick<PagesOptions<HTMLElement>, "host" | "dress">,
): void {
  paginator.setAttribute("no-swipe", ""); // because a finger or a mouse that is dragged turns no page: only `turn` does
  paginator.setAttribute("margin", `${String(ABOVE_AND_BELOW)}px`);
  paginator.open({ sections: [SECTION, SECTION] });
  host.append(paginator); // before the dress, because the margins are a share of its width
  dressUp(paginator, dress);
}

/** Tells the paginator how the pages look, from the next layout on. */
export function dressUp(paginator: Paginator, dress: PageDress): void {
  for (const name of ["max-column-count", "max-column-count-portrait"]) {
    paginator.setAttribute(name, String(dress.columns.count));
  }
  setMargins(paginator, dress);
  paginator.setStyles(styleOfPages(dress));
}

/** Sets the space beside the text. Before each layout anew, because it hangs on the width of the engine. */
export function setMargins(paginator: Paginator, dress: PageDress): void {
  const { width } = paginator.getBoundingClientRect();
  if (width === 0) return;
  const { gap, page } = roomFor(width, dress);
  paginator.setAttribute("gap", `${gap.toFixed(4)}%`);
  paginator.setAttribute("max-inline-size", `${page.toFixed(4)}px`);
}

/** Lays the text out once more when its font could not be measured at once. */
export function renderAfter(font: Promise<void> | undefined, paginator: Paginator): void {
  void font?.then(() => {
    if (paginator.isConnected) paginator.render();
  });
}
