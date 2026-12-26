// The texts of this module, one file per language.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.backup`. */
export const backupWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
