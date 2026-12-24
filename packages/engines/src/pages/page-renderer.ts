// What the module gives away: a renderer that weighs nothing until the first book is opened.
import type { PageRenderer } from "@app/core/contracts";

/**
 * Shows a book in an element of the page.
 *
 * @remarks
 * Of the dress it uses today `columns.count`, the name of the font, the size and the line spacing: the gap comes with W1-43,
 * the files of a font with W1-37, and the rest with W1-36.
 */
export const pageRenderer: PageRenderer<HTMLElement> = {
  open: (options) =>
    import("./open-pages.ts").then(
      ({ openPages }) => openPages(options),
      (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
    ),
};
