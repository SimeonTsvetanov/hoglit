// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.lookup`. */
export const coreLookup = defineModule({
  id: "core.lookup",
  wave: 1,
  what: "Looked-up words and the dictionaries of the reader: their records, and which forms of a word a dictionary could have",
  needs: ["core.contracts", "core.text"],
});
