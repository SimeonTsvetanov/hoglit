// What the module gives away: a renderer that weighs nothing until the first book is opened.
import type { PagesOptions, Result } from "@app/core/contracts";
import type { PagesSoFar } from "./open-pages.ts";

/**
 * Shows a book in an element of the page.
 *
 * @remarks
 * It grows into a `PageRenderer<HTMLElement>`. Today it opens at the beginning of the chapter in which `place` lies, and uses
 * of `dress` only `columns.count`: the gap comes with W1-43 and all the rest with W1-36. {@link PagesSoFar} says what else is
 * missing.
 */
export const pageRenderer = {
  open: (options: PagesOptions<HTMLElement>): Promise<Result<PagesSoFar>> =>
    import("./open-pages.ts").then(
      ({ openPages }) => openPages(options),
      (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
    ),
};
