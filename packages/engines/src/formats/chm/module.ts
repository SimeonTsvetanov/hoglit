// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { chmWords } from "./words.ts";

/** Describes `engine.chm`. */
export const engineChm = defineModule({
  id: "engine.chm",
  wave: 5,
  what: "CHM, the help of Windows",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "CHM files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-chm.ts").then((file) => file.knowsChm),
    opener: () => import("./opener.ts").then((file) => file.chmOpener),
  },
  words: chmWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
