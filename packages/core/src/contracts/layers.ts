// The six layers and which of them each one may use. Module ids and manifests are typed from this table.

/**
 * The layers, named as in `docs/GLOSSARY.md`, each with the layers its modules may need (`docs/PLAN.md` §2).
 *
 * The word is singular although some folders are plural: `packages/engines` holds the layer `engine`.
 */
interface LayersNeededBy {
  core: "core";
  platform: "core" | "platform";
  engine: "core" | "platform" | "engine";
  shell: "core" | "platform" | "engine" | "shell";
  // Not "feature": two features talk through events, so that each can be removed without the other.
  feature: "core" | "platform" | "engine" | "shell";
  // The server is a program of its own; it shares only the pure rules with the app.
  edge: "core";
}

/** Names one layer of the repository. */
export type LayerName = keyof LayersNeededBy;

/**
 * Names a module: its layer, a dot and its own name, such as `feature.notes`.
 *
 * The compiler knows the layers but not the modules: it refuses `features.notes` and accepts `feature.nots`.
 */
export type ModuleId<Layer extends LayerName = LayerName> = `${Layer}.${string}`;

/**
 * Names a module that a module of the given layer may need. Needs never point to a higher layer.
 *
 * @example
 * const allowed: NeededModuleId<"feature"> = "platform.storage";
 */
export type NeededModuleId<Layer extends LayerName> = ModuleId<LayersNeededBy[Layer]>;
