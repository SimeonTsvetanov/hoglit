// The texts of this module, one file per language.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.nowbar`. */
export const nowbarWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
