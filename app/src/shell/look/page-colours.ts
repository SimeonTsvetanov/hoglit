// The colours of the pages of a book. They are apart from the look: whoever reads on Sepia does so by day and in the evening.
// The values stand in the files of the looks, and ui/page-colours.css puts them on whatever has the attribute. Those of a pair
// that the reader has made are written on the element itself (own-paint.ts).
import { type PairId, readPairId } from "@app/core/library";
import type { Look } from "./looks.ts";

/** Every page colour, from the lightest to the darkest: the word in `data-page-colour`. */
export const PAGE_COLOURS = ["paper", "sepia", "graphite", "night"] as const;

/** Names one page colour. */
export type PageColour = (typeof PAGE_COLOURS)[number];

/** What a page can be painted with: one of ours, or the pair of the reader. */
export type ShownColour = PageColour | PairId;

/** The one that goes with each look, for a reader who has chosen none. */
const OF_LOOK: Readonly<Record<Look, PageColour>> = { glass: "paper", dusk: "graphite" };

/**
 * Returns the page colour that the reader has chosen, or the one of the look that is on.
 *
 * @param chosen - As it is stored. A name that this build does not know counts as none.
 */
export function pageColourFor(chosen: string | undefined): ShownColour {
  if (chosen !== undefined && isPair(chosen)) return chosen;
  const look = document.documentElement.dataset["look"];
  return (
    PAGE_COLOURS.find((colour) => colour === chosen) ??
    (look !== undefined && look in OF_LOOK ? OF_LOOK[look as Look] : PAGE_COLOURS[0])
  );
}

const isPair = (chosen: string): chosen is PairId => readPairId(chosen) !== undefined;

/** Calls back whenever another look is on. Returns the function that ends it. */
export function followLook(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-look"] });
  return () => {
    observer.disconnect();
  };
}
