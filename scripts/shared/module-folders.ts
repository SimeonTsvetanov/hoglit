// Where the modules live. The scaffold commands put a new module there; the check of the word files looks for its
// words.
import type { LayerName, ModuleId } from "@app/core/contracts";

/**
 * Where each layer keeps the folders of its modules, each named like its module.
 *
 * @remarks
 * Book formats will live one level deeper, in `engines/formats/<format>/` (docs/PLAN.md §4). The first of them changes
 * {@link moduleFolder}.
 */
export const MODULE_FOLDERS: Readonly<Record<LayerName, string>> = {
  core: "packages/core/src",
  platform: "packages/platform/src",
  engine: "packages/engines/src",
  shell: "app/src/shell",
  feature: "app/src/features",
  edge: "edge/src",
};

/** Returns the two halves of a module id: `feature.notes` is `notes` in the layer `feature`. */
export function splitModuleId(id: ModuleId): { readonly layer: LayerName; readonly name: string } {
  const dot = id.indexOf(".");
  // because a module id begins with its layer
  return { layer: id.slice(0, dot) as LayerName, name: id.slice(dot + 1) };
}

/** Returns the folder of a module, from the root of the repository. */
export function moduleFolder(id: ModuleId): string {
  const { layer, name } = splitModuleId(id);
  return `${MODULE_FOLDERS[layer]}/${name}`;
}
