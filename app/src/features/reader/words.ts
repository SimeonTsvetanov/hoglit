// The texts of this module, one file per language.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.reader`. */
export const readerWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
