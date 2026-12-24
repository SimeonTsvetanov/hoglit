// What the module gives away: a renderer that weighs nothing until the first book is opened.
import type { PagesOptions, Result } from "@app/core/contracts";
import type { PagesSoFar } from "./open-chapter.ts";

/**
 * Shows a book in an element of the page.
 *
 * @remarks
 * It grows into a `PageRenderer<HTMLElement>`. Today it shows the chapter in which `place` lies, from its beginning, and does
 * not use `dress`: {@link PagesSoFar} says what is missing.
 */
export const pageRenderer = {
  open: (options: PagesOptions<HTMLElement>): Promise<Result<PagesSoFar>> =>
    import("./open-chapter.ts").then(
      ({ openChapter }) => openChapter(options),
      (cause: unknown) => ({ ok: false, error: { code: "ENGINE_NOT_LOADED", cause } }),
    ),
};
