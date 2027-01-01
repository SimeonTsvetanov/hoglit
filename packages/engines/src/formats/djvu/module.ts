// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { djvuWords } from "./words.ts";

/** Describes `engine.djvu`. */
export const engineDjvu = defineModule({
  id: "engine.djvu",
  wave: 5,
  what: "DjVu: scanned books, and the text behind their pages",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "DjVu files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-djvu.ts").then((file) => file.knowsDjvu),
    opener: () => import("./opener.ts").then((file) => file.djvuOpener),
  },
  words: djvuWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
