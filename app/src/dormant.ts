// The release switch: the list of modules that sleep. It stands apart from MODULES because the build reads it too, and the
// build runs in Node, which cannot load a screen.
import type { ModuleId } from "@app/core/contracts";

/**
 * Modules that are in the app but switched off for everybody. To wake one, take its line out; `pnpm test` names what else
 * has to be finished by then. Until that day the scripts that only it loads are built, but no reader's device fetches them
 * (app/build/sleeping-parts.ts).
 */
export const DORMANT: ReadonlySet<ModuleId> = new Set<ModuleId>([
  // One line for each, with what it waits for. No line: everything in the app is awake.
  "feature.profile", // the server at api.hoglit.com, the privacy page and the terms (docs/PROFILE.md)
]);
