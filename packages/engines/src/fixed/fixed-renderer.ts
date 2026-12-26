// What the module gives away: a renderer that weighs nothing until the first book with fixed pages is opened.
import type { PageRenderer } from "@app/core/contracts";

/** Shows a book with `fixedPages` in an element of the page. */
export const fixedRenderer: PageRenderer<HTMLElement> = {
  open: (options) =>
    import("./open-fixed.ts").then(
      ({ openFixed }) => openFixed(options),
      (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
    ),
};
