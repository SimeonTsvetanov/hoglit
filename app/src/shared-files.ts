// Where a file waits that another app has shared, until the app is open. It stands beside the composition roots, because both
// sides get it from outside: main.web.ts hands it to platform.files, and app/build/offline.ts writes it into the service
// worker, which imports nothing. The manifest (app/public) names the address and the field too; app/test/manifest.test.ts
// compares them.
import { INTERNAL_ID } from "@app/core/contracts";
import type { SharedPlace } from "@app/platform/files";

/** They are spoken between two releases, as the words in version-messages.ts are: never change one. */
export const SHARED_FILES = {
  address: "/share",
  field: "files",
  // Not with the colon that the stores of a version have, or the worker would take it for an old version and delete it.
  store: `${INTERNAL_ID}-shared`,
  failed: "?share=failed",
} as const satisfies SharedPlace;
