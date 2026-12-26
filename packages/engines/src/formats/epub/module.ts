// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { epubWords } from "./words.ts";

/** Describes `engine.epub`. */
export const engineEpub = defineModule({
  id: "engine.epub",
  wave: 1,
  what: "EPUB 2/3, KEPUB",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "EPUB files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-epub.ts").then((file) => file.knowsEpub),
    opener: () => import("./opener.ts").then((file) => file.epubOpener),
  },
  words: epubWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
