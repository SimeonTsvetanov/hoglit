// Opens a book whose pages are pictures as one long roll. How the pages stand on it: fixed-roll.ts. What hands do: roll-hands.ts.
import type { OpenPages, PagesOptions, Result } from "@app/core/contracts";
import { createQueue, readChapterText } from "@app/engines/pages/renderers";
import { FixedRoll } from "./fixed-roll.ts";
import { followRollHands } from "./roll-hands.ts";

/** Shows a book from `options.place` on, or from its first page. A book without `fixedPages` rejects. */
export async function openFixedRoll(
  options: PagesOptions<HTMLElement>,
): Promise<Result<OpenPages>> {
  const { publication, place } = options;
  const { fixedPages } = publication;
  if (fixedPages === undefined) {
    throw new Error(`"${publication.title}" has no fixed pages. Open it with engine.pages.`);
  }
  const roll = new FixedRoll(options, fixedPages);
  const inTurn = createQueue();
  const shown = await roll.show(place?.chapter ?? 0);
  if (!shown.ok) {
    roll.close();
    return shown;
  }
  const onTap = (across: number): void => {
    roll.rest();
    options.onTap(across);
  };
  followRollHands({ ...options, onTap, element: roll.element, zoom: roll.zoom });
  const { shown: tellShown, seenMarks, mark, close } = roll;
  const value: OpenPages = {
    ...{ shown: tellShown, seenMarks, mark, close },
    turn: (way) => inTurn(() => roll.turn(way)),
    goTo: ({ chapter }) => inTurn(() => roll.show(chapter)),
    wear: (dress) =>
      inTurn(() => {
        roll.wear(dress);
        return Promise.resolve();
      }),
    deselect: () => undefined, // because nothing can be selected in a picture
    readText: (chapter) => readChapterText(publication, chapter),
  };
  return { ok: true, value };
}
