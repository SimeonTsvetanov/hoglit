// Opens a book whose pages are pictures. The way through it stands in way.ts, how the pages look and move in stage.ts, and what hands do in
// hands.ts.
import type { OpenPages, PagesOptions, Result } from "@app/core/contracts";
import { readChapterText } from "@app/engines/pages/renderers";
import { followHands } from "./hands.ts";
import { createStage } from "./stage.ts";
import { createWay } from "./way.ts";

/** Shows a book from `options.place` on, or from its first page. A book without `fixedPages` rejects. */
export async function openFixed(options: PagesOptions<HTMLElement>): Promise<Result<OpenPages>> {
  const { publication } = options;
  const { fixedPages } = publication;
  if (fixedPages === undefined) {
    throw new Error(`"${publication.title}" has no fixed pages. Open it with engine.pages.`);
  }
  const stage = createStage({ ...options, fixedPages });
  const { begin, layAgain, hasBeside, ...way } = createWay(options, stage);
  const shown = await begin();
  if (!shown.ok) {
    stage.close();
    return shown;
  }
  const watcher = new ResizeObserver(layAgain);
  watcher.observe(stage.element);
  followHands({ ...options, stage, hasBeside });
  const value: OpenPages = {
    ...way,
    deselect: () => undefined, // because nothing can be selected in a picture
    readText: (chapter) => readChapterText(publication, chapter),
    close: () => {
      watcher.disconnect();
      stage.close();
    },
  };
  return { ok: true, value };
}
