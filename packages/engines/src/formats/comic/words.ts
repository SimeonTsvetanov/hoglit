// The texts of this module, one file per language.
import { defineWords } from "@app/core/contracts";

/** The word files of `engine.comic`. */
export const comicWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
