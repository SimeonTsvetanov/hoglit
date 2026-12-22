// The door of core.contracts, imported as "@app/core/contracts": what every layer agrees on.
export { EVENTS } from "./events.ts";
export type { EventName, EventPayload, ListenerOf } from "./events.ts";
export type { LayerName, ModuleId, NeededModuleId } from "./layers.ts";
export { defineModule } from "./manifest.ts";
// Every manifest type is exported, although ManifestOf covers them: the compiler writes these names into the declaration
// files of the modules that call defineModule, and stops with TS2883 when it cannot reach one.
export type {
  CoreManifest,
  EdgeManifest,
  EngineManifest,
  FeatureManifest,
  HeardEvents,
  LoadPart,
  ManifestOf,
  ModuleManifest,
  PlatformManifest,
  PublicWords,
  ShellManifest,
  SwitchedOff,
  SwitchName,
  Wave,
} from "./manifest.ts";
export { contracts } from "./module.ts";
