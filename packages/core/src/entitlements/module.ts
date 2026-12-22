// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.entitlements`. */
export const coreEntitlements = defineModule({
  id: "core.entitlements",
  wave: 1,
  what: "The Free/Pro table and the free trials",
  needs: ["core.contracts"],
});
