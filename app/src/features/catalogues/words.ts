// The texts of this module, one file per language: the name in the menu, and apart from it all that only its two screens say.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.catalogues`. */
export const cataloguesWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** What the screens say. Wait for them with `useLaterWords` first. */
export const freeWords = defineWords({
  en: () => import("./later-words/free-en.json"),
  bg: () => import("./later-words/free-bg.json"),
});
