// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.convert`. */
export const coreConvert = defineModule({
  id: "core.convert",
  wave: 6,
  what: "What a book can be converted into, for which screens, and under which name",
  needs: ["core.contracts"],
});
