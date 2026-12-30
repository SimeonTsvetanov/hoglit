// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { converterWords } from "./words.ts";

/** Describes `feature.converter`. What reads and writes the books is loaded with the first conversion. */
export const featureConverter = defineModule({
  id: "feature.converter",
  wave: 6,
  what: "Converts a book into another format, repairs its pictures and cover for an e-ink reader, and cuts or joins a recording by its chapters",
  needs: [
    "core.contracts",
    "core.convert",
    "core.library",
    "engine.convert",
    "platform.files",
    "platform.storage",
    "shell.import",
    "shell.layers",
    "shell.look",
    "shell.registry",
    "shell.words",
  ],
  switchedOff: { by: ["release"], readerNotices: "Only the original file can be saved out" },
  emits: [],
  hears: {},
  slots: {
    "sheet.convert": () => import("./ui/convert-sheet.tsx").then((file) => file.ConvertSheet),
  },
  menu: { place: "convert", label: "title", opens: "sheet.convert" },
  words: converterWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
