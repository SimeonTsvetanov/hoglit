// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `edge.profile`. */
export const edgeProfile = defineModule({
  id: "edge.profile",
  wave: 6,
  what: "Keeps each profile under a scrambled account number; grants special items; refuses impossible data",
  // As approved in docs/architecture/modules.mjs. core.items, core.sync and core.entitlements are not used yet.
  needs: [
    "core.contracts",
    "core.companion",
    "core.items",
    "core.library",
    "core.rewards",
    "core.sessions",
    "core.sync",
    "core.entitlements",
  ],
  switchedOff: {
    by: ["build"],
    readerNotices:
      "Nothing new is saved on the server; every phone keeps its own copy and sends it later",
  },
});
