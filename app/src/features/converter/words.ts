// The texts of this module, one file per language: the name in the menu, and apart from it all that only the sheet says.
import { defineWords } from "@app/core/contracts";
import type sheet from "./later-words/sheet-en.json";

/** The word files of `feature.converter`. */
export const converterWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** What the sheet says. Wait for them with `useLaterWords` first. */
export const sheetWords = defineWords({
  en: () => import("./later-words/sheet-en.json"),
  bg: () => import("./later-words/sheet-bg.json"),
});

/** The keys of the texts of the sheet. */
export type SheetKey = keyof typeof sheet;
