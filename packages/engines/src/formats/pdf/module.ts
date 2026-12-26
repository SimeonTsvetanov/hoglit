// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { pdfWords } from "./words.ts";

/** Describes `engine.pdf`. */
export const enginePdf = defineModule({
  id: "engine.pdf",
  wave: 5,
  what: "PDF: its pages as they are, and the text in them",
  needs: ["core.contracts", "engine.books"],
  switchedOff: { by: ["release"], readerNotices: "PDF files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-pdf.ts").then((file) => file.knowsPdf),
    opener: () => import("./opener.ts").then((file) => file.pdfOpener),
  },
  words: pdfWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
