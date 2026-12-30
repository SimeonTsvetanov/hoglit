// What the module gives away: a renderer that weighs nothing until the first book is opened.
import type { PageRenderer } from "@app/core/contracts";
import { openByFlow } from "./by-flow.ts";

/**
 * Shows a book in an element of the page.
 */
export const pageRenderer: PageRenderer<HTMLElement> = {
  open: (options) =>
    openByFlow(options, {
      pages: () => import("./open-pages.ts").then(({ openPages }) => openPages),
      roll: () => import("./roll/open-roll.ts").then(({ openRoll }) => openRoll),
    }),
};
