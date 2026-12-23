// The manifest of this module.
import { defineModule } from "../contracts/index.ts";

/** Describes `core.entitlements`. */
export const coreEntitlements = defineModule({
  id: "core.entitlements",
  wave: 1,
  // docs/DECISIONS.md, 2026-12-23, wave 1, answer 16.
  what: "The Free/Pro table; the free trials from wave 6",
  needs: ["core.contracts"],
});
