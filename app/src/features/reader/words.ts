// The texts of this module, one file per language.
import { defineWords, type WordFiles } from "@app/core/contracts";

/** The word files of `feature.reader`. */
export const readerWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** Names one text of this module. */
export type ReaderKey = typeof readerWords extends WordFiles<infer Key> ? Key : never;
