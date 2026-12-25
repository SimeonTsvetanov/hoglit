// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { searchWords } from "./words.ts";

/** Describes `feature.search`. */
export const featureSearch = defineModule({
  id: "feature.search",
  wave: 3,
  what: "Finds words in the open book, shows each place with what stands around it, and marks them on the page",
  needs: [
    "core.contracts",
    "core.locator",
    "core.sessions",
    "core.text",
    "shell.layers",
    "shell.look",
    "shell.reading",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No search inside a book" },
  emits: [],
  hears: {},
  slots: {
    "sheet.search": () => import("./ui/search-sheet.tsx").then((file) => file.SearchSheet),
    "reader.opened": () => import("./open-searches.ts").then((file) => file.followBook),
  },
  words: searchWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
