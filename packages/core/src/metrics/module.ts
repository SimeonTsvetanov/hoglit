// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.metrics`. */
export const coreMetrics = defineModule({
  id: "core.metrics",
  wave: 1,
  what: "One small named query per number, over everything, some days or one book",
  needs: ["core.companion", "core.contracts", "core.library", "core.locator", "core.sessions"],
});
