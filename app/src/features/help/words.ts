// The texts of this module, one file per language, and the answers apart.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.help`. */
export const helpWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** The questions and answers of the screen Help. They come with that screen, and not at its start. */
export const answerWords = defineWords({
  en: () => import("./help-words/help-en.json"),
  bg: () => import("./help-words/help-bg.json"),
});
