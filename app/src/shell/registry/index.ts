// The door of shell.registry: starts the modules of this build and says which of them are on.
// `switchedOffBy` is not offered: whoever wants to know asks the registry (`offBy`).
export type { AppModule } from "./app-module.ts";
export { shellRegistry } from "./module.ts";
export { opensOf } from "./openers.ts";
export { startRegistry } from "./registry.ts";
export type { Registry, RegistryOptions } from "./registry.ts";
export { hasSwitch, PERSONAL_SWITCH } from "./switches.ts";
export type { SwitchStates } from "./switches.ts";
export { RegistryContext, useRegistry, useRunningModules } from "./use-registry.ts";
