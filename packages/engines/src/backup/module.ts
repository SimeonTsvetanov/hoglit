// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `engine.backup`. */
export const engineBackup = defineModule({
  id: "engine.backup",
  wave: 3,
  what: "The backup file: a ZIP with all records and, if the reader wants them, the books",
  needs: ["core.contracts", "engine.books"],
  switchedOff: "never",
  emits: [],
  hears: {},
  publicWords: "none",
});
