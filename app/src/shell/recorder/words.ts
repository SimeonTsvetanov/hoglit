// The texts of this module.
import { defineWords } from "@app/core/contracts";

/** Loads them. */
export const recorderWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
