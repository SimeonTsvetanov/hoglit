// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.library`. */
export const coreLibrary = defineModule({
  id: "core.library",
  wave: 1,
  what: "Metadata clean-up, series, text and audio editions of one book, sorting, search",
  needs: ["core.contracts", "core.text"],
});
