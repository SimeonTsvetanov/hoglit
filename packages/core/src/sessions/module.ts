// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.sessions`. */
export const coreSessions = defineModule({
  id: "core.sessions",
  wave: 1,
  what: "What counts as active reading and, from wave 2, listening; reading speed and time left",
  needs: ["core.contracts"],
});
