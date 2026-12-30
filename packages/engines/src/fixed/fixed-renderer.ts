// What the module gives away: a renderer that weighs nothing until the first book with fixed pages is opened.
import type { PageRenderer } from "@app/core/contracts";
import { openByFlow } from "@app/engines/pages";

/** Shows a book with `fixedPages` in an element of the page. */
export const fixedRenderer: PageRenderer<HTMLElement> = {
  open: (options) =>
    openByFlow(options, {
      pages: () => import("./open-fixed.ts").then(({ openFixed }) => openFixed),
      roll: () => import("./roll/open-fixed-roll.ts").then(({ openFixedRoll }) => openFixedRoll),
    }),
};
