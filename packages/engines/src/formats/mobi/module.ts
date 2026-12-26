// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { mobiWords } from "./words.ts";

/** Describes `engine.mobi`. */
export const engineMobi = defineModule({
  id: "engine.mobi",
  wave: 5,
  what: "MOBI, AZW3 without a lock",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "MOBI and AZW3 files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-mobi.ts").then((file) => file.knowsMobi),
    opener: () => import("./opener.ts").then((file) => file.mobiOpener),
  },
  words: mobiWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
