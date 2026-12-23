// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { libraryWords } from "./words.ts";

/** Describes `feature.library`. */
export const featureLibrary = defineModule({
  id: "feature.library",
  wave: 1,
  what: "The home screen: the book to continue, shelf, import, search",
  needs: ["shell.layers", "shell.look", "shell.words"],
  switchedOff: "never",
  emits: [],
  hears: {},
  slots: {
    "main.shelf": () => import("./ui/shelf-screen.tsx").then((file) => file.ShelfScreen),
  },
  words: libraryWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
