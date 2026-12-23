// The build switch and the release switch, as two lists. Both stand outside the shell, which may not import a feature.
// Core modules are not listed: whoever needs a core rule imports it directly.
import type { ModuleId } from "@app/core/contracts";
import { platformStorage } from "@app/platform/storage";
import { shellEvents } from "./shell/events/index.ts";
import { type AppModule, shellRegistry } from "./shell/registry/index.ts";

/** The modules of this app. A module without a line here is not in the built files. */
export const MODULES: readonly AppModule[] = [platformStorage, shellRegistry, shellEvents];

/** The release switch: modules that ship but sleep. */
export const DORMANT: ReadonlySet<ModuleId> = new Set();
