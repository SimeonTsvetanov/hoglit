// Decides what goes when a module is removed: its folder, and the lines elsewhere that are there only because the module
// is built. Afterwards the repository is as before the module was built, and the module is a planned one again.
//
// So these stay, although they name it: its line in the module plan, its row in the Free/Pro table and the sentence of the
// website beside it, its events, which are a contract, and every storage step, because what a reader has stored outlives
// the module. Its row in the documents is generated.
import type { LayerName, ModuleId } from "@app/core/contracts";
import { LAYER_RULES } from "../scaffold/module-layers.ts";
import { manifestName } from "../scaffold/module-manifest.ts";
import type { EditedFile } from "../shared/code-lists.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { MODULE_FOLDERS, moduleFolder, splitModuleId } from "../shared/module-folders.ts";
import { isInside } from "../structure/paths.ts";
import type { FileTexts } from "../structure/repository.ts";
import { removeDoors, removeImport, removeItems } from "./remove-line.ts";

/** The file with `MODULES`. */
export const MODULE_LIST = "app/src/modules.ts";
/** A failure without words fails the build, and the words of a failure lie in the folder of its module. */
const ERROR_LIST = "packages/core/src/contracts/errors.ts";
const BROWSER_TESTS = "tests/e2e";

/** A file that loses a line. */
interface ChangedFile extends EditedFile {
  /** What it loses, for the report: "its import and its line in MODULES". */
  readonly loses: string;
}

/** Everything that goes with a module. */
export interface Removal {
  /** Folders and files, each by its path from the root. */
  readonly deleted: readonly string[];
  /** With the text that is left. */
  readonly changed: readonly ChangedFile[];
}

/**
 * Finds what goes with a module.
 *
 * @param texts - Every file of the repository, by its path from the root.
 * @throws {@link ExpectedFailure} when a part that every module has is not found. A part left behind in silence would
 * make the test prove less than it says.
 */
export function planRemoval(id: ModuleId, texts: FileTexts): Removal {
  const folder = moduleFolder(id);
  const paths = [...texts.keys()];
  if (!paths.some((path) => isInside(path, folder))) {
    throw new ExpectedFailure(
      `${id} is not in ${folder}: move it there, or teach moduleFolder (scripts/shared/module-folders.ts) its place.`,
    );
  }
  return {
    deleted: [folder, ...findBrowserTests(id, paths)],
    changed: [
      takeOutOfModuleList(id, texts),
      takeOutOfErrorList(id, texts),
      closeDoors(id, texts),
    ].filter((change) => change !== undefined),
  };
}

/**
 * Finds the browser tests that are about one module only: a file or a folder that has its id or its name, such as
 * `pages/<name>/` or `shipped/<name>.spec.ts`. The name counts only while no other layer has a module of that name:
 * `pages/player/` could be about `engine.player`, which stays when `feature.player` goes.
 */
function findBrowserTests(id: ModuleId, paths: readonly string[]): readonly string[] {
  const { name } = splitModuleId(id);
  const names = isNameShared(name, paths) ? [id] : [id, name];
  const found = paths
    .filter((path) => isInside(path, BROWSER_TESTS))
    .flatMap((path) => {
      const parts = path.split("/");
      const last = parts.findIndex((part) =>
        names.some((own) => part === own || part.startsWith(`${own}.`)),
      );
      return last === -1 ? [] : [parts.slice(0, last + 1).join("/")];
    });
  return [...new Set(found)]; // because each file of such a folder leads to the folder
}

function isNameShared(name: string, paths: readonly string[]): boolean {
  const layers = Object.keys(MODULE_FOLDERS) as LayerName[]; // because the table has the layers as its keys
  const folders = layers.map((layer) => moduleFolder(`${layer}.${name}`));
  return folders.filter((folder) => paths.some((path) => isInside(path, folder))).length > 1;
}

function takeOutOfModuleList(id: ModuleId, texts: FileTexts): ChangedFile {
  const file = readFile(MODULE_LIST, texts);
  const manifest = manifestName(id);
  const text = removeItems(file, { list: "MODULES", value: manifest });
  if (text === file.text) {
    throw new ExpectedFailure(
      `${MODULE_LIST} has no line ${manifest} in MODULES: write the list out, one manifest on each line.`,
    );
  }
  return {
    path: file.path,
    text: removeImport({ path: file.path, text }, manifest),
    loses: "its import and its line in MODULES",
  };
}

function takeOutOfErrorList(id: ModuleId, texts: FileTexts): ChangedFile | undefined {
  const file = readFile(ERROR_LIST, texts);
  const text = removeItems(file, { list: "ERROR_CODES", value: JSON.stringify(id) });
  return text === file.text ? undefined : { path: file.path, text, loses: "its failure codes" };
}

function closeDoors(id: ModuleId, texts: FileTexts): ChangedFile | undefined {
  const { layer, name } = splitModuleId(id);
  const { package: ownPackage } = LAYER_RULES[layer];
  if (ownPackage === undefined) return undefined; // because in app/ a path leads to a module, not a door of a package
  const file = readFile(`${ownPackage.folder}/package.json`, texts);
  return { path: file.path, text: removeDoors(file, name), loses: "its doors" };
}

function readFile(path: string, texts: FileTexts): EditedFile {
  const text = texts.get(path);
  if (text === undefined) {
    throw new ExpectedFailure(
      `There is no ${path}, which names the modules: correct its path in scripts/removal/plan-removal.ts.`,
    );
  }
  return { path, text };
}
