// What the module gives away: a renderer that weighs nothing until the first book is opened.
import type { PageRenderer } from "@app/core/contracts";

/**
 * Shows a book in an element of the page.
 *
 * @remarks
 * One thing of the dress does not count yet: the gap between two pages comes with W1-43.
 */
export const pageRenderer: PageRenderer<HTMLElement> = {
  open: (options) =>
    import("./open-pages.ts").then(
      ({ openPages }) => openPages(options),
      (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
    ),
};
