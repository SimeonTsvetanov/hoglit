// The checks of the module list at the start. The compiler sees one manifest at a time; whether it fits the other
// manifests, the bodies, DORMANT and the Free/Pro table shows only here. Every message names the module and the repair.
import type { ModuleId } from "@app/core/contracts";
import { tierOf } from "@app/core/entitlements";
import type { AppModule } from "./app-module.ts";
import { opensOf } from "./openers.ts";
import type { RegistryOptions } from "./registry.ts";
import { hasSwitch } from "./switches.ts";

/** Throws for the first fault in the module list. `startRegistry` says which faults there are. */
export function checkModuleList({
  modules,
  bodies,
  dormant,
}: Pick<RegistryOptions, "modules" | "bodies" | "dormant">): void {
  const listed = new Set<ModuleId>();
  for (const { id } of modules) {
    if (listed.has(id)) {
      throw new Error(`${id} is in the module list twice. Remove one of its two lines in MODULES.`);
    }
    listed.add(id);
  }
  const bound = new Set<ModuleId>(bodies.map(({ port }) => port.id));
  const formatEngines = new Set<ModuleId>(
    modules.filter((module) => opensOf(module) !== undefined).map(({ id }) => id),
  );
  for (const module of modules) {
    checkNeeds(module, listed, bound);
    checkNoFormatNeeded(module, formatEngines);
    checkSwitches(module, dormant);
  }
}

/** The platform modules that offer no port, because they stand on the ports of others: nobody can choose a body for them. */
const WITHOUT_PORT: ReadonlySet<ModuleId> = new Set(["platform.profile"]);

function checkNeeds(
  { id, needs }: AppModule,
  listed: ReadonlySet<ModuleId>,
  bound: ReadonlySet<ModuleId>,
): void {
  for (const need of needs) {
    // Core rules are imported directly and are never in the list.
    if (need.startsWith("core.")) continue;
    if (!listed.has(need)) {
      throw new Error(
        `${id} needs ${need}, which is not in the module list. ` +
          `Add the manifest of ${need} to MODULES, or remove it from the "needs" of ${id}.`,
      );
    }
    if (need.startsWith("platform.") && !WITHOUT_PORT.has(need) && !bound.has(need)) {
      throw new Error(
        `${id} needs ${need}, whose port has no body. ` +
          `Hand a body to startRegistry, made with the "bind" of that port.`,
      );
    }
  }
}

/** A format that somebody needs by name could be neither switched off nor removed (docs/STACK.md, "The removal test"). */
function checkNoFormatNeeded({ id, needs }: AppModule, formatEngines: ReadonlySet<ModuleId>): void {
  const need = needs.find((needed) => formatEngines.has(needed));
  if (need === undefined) return;
  throw new Error(
    `${id} needs ${need}, which opens a book format, and nobody may rely on one format. ` +
      `Remove it from the "needs" of ${id}, and find the engine by the content of the file: "openerOf" of the context.`,
  );
}

function checkSwitches(module: AppModule, dormant: ReadonlySet<ModuleId>): void {
  const { id, switchedOff } = module;
  if (dormant.has(id) && !hasSwitch(module, "release")) {
    throw new Error(
      `${id} is in DORMANT, but its manifest does not name the release switch. ` +
        `Add "release" to its "switchedOff.by", or remove it from DORMANT.`,
    );
  }
  if (tierOf(id) === "pro" && switchedOff === "never") {
    throw new Error(
      `${id} is Pro in core.entitlements, but its manifest says that it is never switched off. ` +
        `Say in "switchedOff" what the reader notices without it, or change its row in core.entitlements.`,
    );
  }
}
