// The build switch and the release switch, as two lists. Both stand outside the shell, which may not import a feature.
import type { ModuleId } from "@app/core/contracts";
import type { AppModule } from "./shell/registry/index.ts";

/** The modules of this app. A module without a line here is not in the built files. */
export const MODULES: readonly AppModule[] = [];

/** The release switch: modules that ship but sleep. */
export const DORMANT: ReadonlySet<ModuleId> = new Set();
