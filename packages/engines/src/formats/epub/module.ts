// The manifest of this module. Every reader loads it with the first screen, so it imports only what tells an EPUB by its
// first bytes; the rest comes when the first book is opened.
import { defineModule } from "@app/core/contracts";
import { knowsEpub } from "./knows-epub.ts";
import { epubWords } from "./words.ts";

/** Describes `engine.epub`. */
export const engineEpub = defineModule({
  id: "engine.epub",
  wave: 1,
  what: "EPUB 2/3, KEPUB",
  needs: ["core.contracts", "core.text"],
  switchedOff: { by: ["release"], readerNotices: "EPUB files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: knowsEpub,
    opener: () => import("./opener.ts").then((file) => file.epubOpener),
  },
  words: epubWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
