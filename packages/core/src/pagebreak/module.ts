// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.pagebreak`. */
export const corePagebreak = defineModule({
  id: "core.pagebreak",
  wave: 1,
  what: "Decides where a page may end: plain fill first, sentence or clause ends from wave 3",
  // core.text joins with the first rule that knows sentences, in wave 3; its line in the module plan then names it too.
  needs: ["core.contracts"],
});
