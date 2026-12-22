// The manifest of this module.
import { defineModule } from "@app/core/contracts";

/** Describes `shell.registry`. */
export const shellRegistry = defineModule({
  id: "shell.registry",
  wave: 1,
  what: "List of modules and their switches; loads a module when first needed",
  needs: ["core.contracts", "core.entitlements", "shell.events"],
  switchedOff: "never",
  emits: [],
  hears: {},
});
