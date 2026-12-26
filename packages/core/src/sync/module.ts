// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.sync`. */
export const coreSync = defineModule({
  id: "core.sync",
  wave: 4,
  what: "What of a reader goes from one device to another, how two versions of it join, and what is new since the last time",
  needs: ["core.companion", "core.contracts", "core.library", "core.rewards", "core.sessions"],
});
