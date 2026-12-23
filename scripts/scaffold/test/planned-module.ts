// A made-up line of the module plan, for tests that say only what they are about.
import type { ModuleId } from "@app/core/contracts";
import type { PlannedModule } from "../module-plan.ts";

/** Makes a planned module that needs, sends and hears nothing, unless the test says otherwise. */
export function plannedModule(id: ModuleId, own: Partial<PlannedModule> = {}): PlannedModule {
  return {
    id,
    what: "Does something",
    wave: 3,
    needs: [],
    emits: [],
    hears: [],
    tier: "none",
    off: undefined,
    slot: "",
    ...own,
  };
}
