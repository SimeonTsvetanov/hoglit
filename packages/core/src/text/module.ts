// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.text`. */
export const coreText = defineModule({
  id: "core.text",
  wave: 1,
  what: "Sentences, Bulgarian abbreviations and dialogue dashes, telling a Bulgarian text by its letters; Cyrillic charset detection from wave 5",
  needs: ["core.contracts"],
});
