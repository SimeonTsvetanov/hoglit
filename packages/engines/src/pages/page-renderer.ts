// What the module gives away: a renderer that weighs nothing until the first book is opened.
import type { PageRenderer } from "@app/core/contracts";

/**
 * Shows a book in an element of the page.
 *
 * @remarks
 * Two things of the dress do not count yet: the files of a font come with W1-37, and the gap between two pages with W1-43.
 */
export const pageRenderer: PageRenderer<HTMLElement> = {
  open: (options) =>
    import("./open-pages.ts").then(
      ({ openPages }) => openPages(options),
      (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
    ),
};
