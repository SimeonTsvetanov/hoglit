// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.companion`. */
export const coreCompanion = defineModule({
  id: "core.companion",
  wave: 1,
  what: "Growth curve, 100 levels and stars after them, six ages, and the gift of each level for the room; from wave 4 it also knows the highest level reached, which never falls, and alone decides the finds from the sea between levels and the earned currency",
  // The sessions of core.sessions arrive as arguments, and their type is in core.contracts.
  needs: ["core.contracts"],
});
