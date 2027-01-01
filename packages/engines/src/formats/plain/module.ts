// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { plainWords } from "./words.ts";

/** Describes `engine.plain`. */
export const enginePlain = defineModule({
  id: "engine.plain",
  wave: 5,
  what: "TXT, Markdown, HTML, MHTML, SFB",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "Plain-text files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-plain.ts").then((file) => file.knowsPlain),
    opener: () => import("./opener.ts").then((file) => file.plainOpener),
  },
  words: plainWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
