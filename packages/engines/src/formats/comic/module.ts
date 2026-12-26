// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { comicWords } from "./words.ts";

/** Describes `engine.comic`. */
export const engineComic = defineModule({
  id: "engine.comic",
  wave: 5,
  what: "CBZ, CBR, CB7 and CBT: pictures in an archive, one for each page",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "Comics do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-comic.ts").then((file) => file.knowsComic),
    opener: () => import("./opener.ts").then((file) => file.comicOpener),
  },
  words: comicWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
