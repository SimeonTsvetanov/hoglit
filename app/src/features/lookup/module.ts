// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { lookupWords } from "./words.ts";

/** Describes `feature.lookup`. What reads a dictionary is loaded with the first word. */
export const featureLookup = defineModule({
  id: "feature.lookup",
  wave: 3,
  what: "Dictionaries for the selected word, and the list My words",
  needs: [
    "core.contracts",
    "core.lookup",
    "core.text",
    "engine.dictionary",
    "platform.files",
    "platform.storage",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.reading",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "No Dictionary button, and no tab My words" },
  emits: [],
  hears: {},
  slots: {
    "reader.word": () => import("./ui/word-action.tsx").then((file) => file.WordAction),
    "sheet.word": () => import("./ui/word-sheet.tsx").then((file) => file.WordSheet),
    "notes.words": () => import("./ui/words-list.tsx").then((file) => file.WordsList),
  },
  settings: {
    place: "dictionaries",
    load: () => import("./ui/dictionaries-section.tsx").then((file) => file.DictionariesSection),
  },
  words: lookupWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
