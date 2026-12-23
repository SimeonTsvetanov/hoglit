// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.locator`. */
export const coreLocator = defineModule({
  id: "core.locator",
  wave: 1,
  what: "A place in a book that survives font, screen and engine changes; maps text to audio from wave 6",
  needs: ["core.contracts", "core.text"],
});
