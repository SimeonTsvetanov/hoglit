// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { readerWords } from "./words.ts";

/**
 * Describes `feature.reader`. The screen is loaded when the first book is opened, and the engines behind it with it.
 * `find-held-back.ts` is loaded at every start, before anything is drawn, so it stays small and imports no component.
 */
export const featureReader = defineModule({
  id: "feature.reader",
  wave: 1,
  what: "Reading screen: pages, contents, Aa; what others add to it stands on it",
  needs: [
    "core.library",
    "core.locator",
    "core.sessions",
    "core.text",
    "engine.fixed",
    "engine.pages",
    "platform.files",
    "platform.keys",
    "platform.storage",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.motion",
    "shell.panes",
    "shell.reading",
    "shell.recorder",
    "shell.registry",
    "shell.words",
  ],
  switchedOff: "never",
  emits: ["position.changed", "chapter.ended", "book.finished"],
  hears: {},
  slots: {
    "sheet.text": () => import("./ui/text-sheet.tsx").then((file) => file.TextSheet),
    "sheet.text-of-new-books": () =>
      import("./ui/new-books-sheet.tsx").then((file) => file.NewBooksSheet),
    "sheet.own-colours": () =>
      import("./ui/own-colours-sheet.tsx").then((file) => file.OwnColoursSheet),
    "full.reader": () => import("./ui/reader-screen.tsx").then((file) => file.ReaderScreen),
    "sheet.more": () => import("./ui/more-sheet.tsx").then((file) => file.MoreSheet),
    "sheet.contents": () => import("./ui/contents-sheet.tsx").then((file) => file.ContentsSheet),
    "sheet.book-note": () => import("./ui/book-note-sheet.tsx").then((file) => file.BookNoteSheet),
    "alert.picture": () =>
      import("./picture/picture-screen.tsx").then((file) => file.PictureScreen),
    "app.held-back": () => import("./find-held-back.ts").then((file) => file.findHeldBack),
  },
  settings: {
    place: "reading",
    load: () => import("./ui/reading-section.tsx").then((file) => file.ReadingSection),
  },
  words: readerWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
