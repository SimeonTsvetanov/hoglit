// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { wordsWords } from "./words.ts";

/** Describes `shell.words`. */
export const shellWords = defineModule({
  id: "shell.words",
  wave: 1,
  what: "English and Bulgarian texts, one small file per module",
  needs: ["platform.storage"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: wordsWords,
});
