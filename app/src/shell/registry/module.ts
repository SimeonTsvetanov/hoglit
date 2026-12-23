// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import { registryWords } from "./words.ts";

/** Describes `shell.registry`. */
export const shellRegistry = defineModule({
  id: "shell.registry",
  wave: 1,
  what: "List of modules and their switches; loads a module when first needed",
  needs: ["core.contracts", "core.entitlements", "shell.events"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: registryWords,
});
