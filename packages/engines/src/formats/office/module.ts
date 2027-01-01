// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { officeWords } from "./words.ts";

/** Describes `engine.office`. */
export const engineOffice = defineModule({
  id: "engine.office",
  wave: 5,
  what: "DOCX, DOC, ODT, RTF",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "Office documents do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-office.ts").then((file) => file.knowsOffice),
    opener: () => import("./opener.ts").then((file) => file.officeOpener),
  },
  words: officeWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
