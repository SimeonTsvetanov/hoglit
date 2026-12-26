// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { fb2Words } from "./words.ts";

/** Describes `engine.fb2`. */
export const engineFb2 = defineModule({
  id: "engine.fb2",
  wave: 5,
  what: "FB2, FB2.ZIP",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "FB2 files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-fb2.ts").then((file) => file.knowsFb2),
    opener: () => import("./opener.ts").then((file) => file.fb2Opener),
  },
  words: fb2Words,
  publicWords: { sentence: "public.sentence", questions: [] },
});
