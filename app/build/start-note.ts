// What the reader sees when the app does not open. It stands in the page itself, because the script that would say it may
// be the very thing that did not come. The style file shows it only after a while (`.start-note`), and the first drawing
// of the app removes it.
import type { Plugin } from "vite";
import { APP_PAGE } from "./addresses.ts";
import { writeFailure } from "./failure-words.ts";

/** The place in the page that the app draws into. */
const EMPTY_APP = '<div id="app"></div>';

/** Writes the start note into the empty app of the page. */
export function addStartNote(): Plugin {
  return {
    name: "start-note",
    transformIndexHtml: (page, { path }) => {
      if (path !== APP_PAGE) return page;
      if (!page.includes(EMPTY_APP)) {
        throw new Error(
          `The page has no ${EMPTY_APP}, so a reader whose app does not open would see nothing. ` +
            "Write it in app/index.html exactly like this.",
        );
      }
      const { markup } = writeFailure("APP_NOT_STARTED");
      return page.replace(
        EMPTY_APP,
        () => `<div id="app"><div class="start-note">${markup}</div></div>`,
      );
    },
  };
}
