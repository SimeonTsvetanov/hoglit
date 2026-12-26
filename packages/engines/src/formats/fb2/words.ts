// The texts of this module, one file per language.
import { defineWords } from "@app/core/contracts";

/** The word files of `engine.fb2`. */
export const fb2Words = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
