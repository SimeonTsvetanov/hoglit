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
    "core.metrics",
    "core.sessions",
    "engine.player",
    "platform.files",
    "platform.storage",
    "shell.daylight",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.motion",
    "shell.recorder",
    "shell.registry",
    "shell.words",
  ],
  switchedOff: "never",
  emits: ["book.removed", "book.finished", "position.changed"],
  hears: {
    "book.added": () => import("./hear-events.ts").then((file) => file.showNewBook),
    "position.changed": () => import("./hear-events.ts").then((file) => file.showNewPlace),
    "book.finished": () => import("./hear-events.ts").then((file) => file.keepFinished),
  },
  slots: {
    "main.shelf": () => import("./ui/shelf-screen.tsx").then((file) => file.ShelfScreen),
    "sheet.menu": () => import("./ui/menu-sheet.tsx").then((file) => file.MenuSheet),
    "sheet.book": () => import("./ui/book-sheet.tsx").then((file) => file.BookSheet),
    "sheet.pick-book": () => import("./ui/pick-book-sheet.tsx").then((file) => file.PickBookSheet),
    "sheet.finished-book": () =>
      import("./ui/finished-book-sheet.tsx").then((file) => file.FinishedBookSheet),
    "sheet.wishes": () => import("./ui/wishes-sheet.tsx").then((file) => file.WishesSheet),
    "sheet.choose-own-shelf": () =>
      import("./ui/choose-own-shelf-sheet.tsx").then((file) => file.ChooseOwnShelfSheet),
    "sheet.own-shelf": () => import("./ui/own-shelf-sheet.tsx").then((file) => file.OwnShelfSheet),
    "sheet.fill-own-shelf": () =>
      import("./ui/fill-own-shelf-sheet.tsx").then((file) => file.FillOwnShelfSheet),
    "sheet.year-goal": () => import("./ui/year-goal-sheet.tsx").then((file) => file.YearGoalSheet),
    "alert.remove-book": () => import("./ui/removal-alert.tsx").then((file) => file.RemovalAlert),
    "alert.add-shared": () => import("./ui/shared-alert.tsx").then((file) => file.SharedAlert),
    "app.to-continue": () => import("./to-continue.ts").then((file) => file.findToContinue),
    "app.has-book": () => import("./has-book.ts").then((file) => file.hasBook),
  },
  settings: {
    place: "space",
    load: () => import("./ui/space-section.tsx").then((file) => file.SpaceSection),
  },
  menu: { place: "shelf", label: "shelf.title", opens: "main.shelf" },
  words: libraryWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
