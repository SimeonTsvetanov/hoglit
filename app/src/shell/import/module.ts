// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { importWords } from "./words.ts";

/** Describes `shell.import`. */
export const shellImport = defineModule({
  id: "shell.import",
  wave: 1,
  what: "The one way in for every book: recognises the file, keeps the original and its record, says that a book was added",
  needs: [
    "core.contracts",
    "core.library",
    "core.lookup",
    "platform.files",
    "platform.storage",
    "shell.registry",
    "shell.events",
  ],
  switchedOff: "never",
  emits: ["book.added"],
  hears: {},
  words: importWords,
});
