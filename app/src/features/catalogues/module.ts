// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { cataloguesWords } from "./words.ts";

/** Describes `feature.catalogues`. Its lists come with the app and are loaded with its screen, so nobody is asked before a book is wanted. */
export const featureCatalogues = defineModule({
  id: "feature.catalogues",
  wave: 5,
  what: "Free books and recordings that nobody has a right in any more: lists to look through, and one tap that brings a book from its library to the shelf",
  needs: [
    "core.contracts",
    "core.text",
    "platform.files",
    "platform.net",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "Books come only from files" },
  emits: [],
  hears: {},
  slots: {
    "main.free-books": () =>
      import("./ui/free-books-screen.tsx").then((file) => file.FreeBooksScreen),
    "sheet.free-book": () => import("./ui/free-book-sheet.tsx").then((file) => file.FreeBookSheet),
  },
  menu: { place: "free", label: "title", opens: "main.free-books" },
  words: cataloguesWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
