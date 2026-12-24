// The texts of this module, one file per language.
import { defineWords, type WordFiles } from "@app/core/contracts";

/** The word files of `feature.player`. */
export const playerWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** Names one text of this module. */
export type PlayerKey = typeof playerWords extends WordFiles<infer Key> ? Key : never;
