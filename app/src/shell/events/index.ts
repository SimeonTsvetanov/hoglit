// The door of shell.events. The bus itself stays inside: a module sends through its context, and only the registry
// connects listeners. TODO(T-08): the bus.
export { shellEvents } from "./module.ts";
