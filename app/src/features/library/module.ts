// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { libraryWords } from "./words.ts";

/** Describes `feature.library`. */
export const featureLibrary = defineModule({
  id: "feature.library",
  wave: 1,
  what: "The home screen: the book to continue, shelf, import, search",
  needs: [
    "core.library",
    "core.locator",
    "core.sessions",
    "platform.files",
    "platform.storage",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.words",
  ],
  switchedOff: "never",
  emits: [],
  hears: {
    "book.added": () => import("./hear-events.ts").then((file) => file.showNewBook),
    "position.changed": () => import("./hear-events.ts").then((file) => file.showNewPlace),
    "book.finished": () => import("./hear-events.ts").then((file) => file.keepFinished),
  },
  slots: {
    "main.shelf": () => import("./ui/shelf-screen.tsx").then((file) => file.ShelfScreen),
    "app.has-book": () => import("./has-book.ts").then((file) => file.hasBook),
  },
  words: libraryWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
