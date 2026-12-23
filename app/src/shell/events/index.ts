// The door of shell.events. Only shell.registry starts a bus: every other module sends through its context and hears
// through its manifest, so that nothing happens on the bus that no manifest names.
export { createEventBus } from "./bus.ts";
export { shellEvents } from "./module.ts";
