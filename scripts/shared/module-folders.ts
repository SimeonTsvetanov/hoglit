// Where the modules live. The scaffold commands put a new module there; the check of the word files looks for its
// words.
import type { LayerName, ModuleId } from "@app/core/contracts";

/** Where each layer keeps the folders of its modules, each named like its module. */
export const MODULE_FOLDERS: Readonly<Record<LayerName, string>> = {
  core: "packages/core/src",
  platform: "packages/platform/src",
  engine: "packages/engines/src",
  shell: "app/src/shell",
  feature: "app/src/features",
  edge: "edge/src",
};

/**
 * The engines that open a book format. They stand together, one level deeper than the others: `engines/formats/<format>/`
 * (docs/PLAN.md §4). A new one gets its name here before its draft is made; a test compares the built ones with this list.
 */
const BOOK_FORMATS: ReadonlySet<string> = new Set([
  "audiofile",
  "chm",
  "djvu",
  "comic",
  "epub",
  "fb2",
  "mobi",
  "office",
  "pdf",
  "plain",
]);

/** Says whether a module is an engine that opens a book format. */
export function isBookFormat(id: ModuleId): boolean {
  const { layer, name } = splitModuleId(id);
  return layer === "engine" && BOOK_FORMATS.has(name);
}

/** Returns the two halves of a module id: `feature.notes` is `notes` in the layer `feature`. */
export function splitModuleId(id: ModuleId): { readonly layer: LayerName; readonly name: string } {
  const dot = id.indexOf(".");
  // because a module id begins with its layer
  return { layer: id.slice(0, dot) as LayerName, name: id.slice(dot + 1) };
}

/** Returns the folder of a module, from the root of the repository. */
export function moduleFolder(id: ModuleId): string {
  const { layer, name } = splitModuleId(id);
  const group = isBookFormat(id) ? "/formats" : "";
  return `${MODULE_FOLDERS[layer]}${group}/${name}`;
}
