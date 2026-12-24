// The texts of this module: the ways in which an import can go wrong that no engine and no storage knows.
import { defineWords } from "@app/core/contracts";

/** Loads them. */
export const importWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});
