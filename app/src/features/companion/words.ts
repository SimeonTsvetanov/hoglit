// The texts that this module has from the first moment on, one file per language. All others: later-words.ts.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.companion`. */
export const companionWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
