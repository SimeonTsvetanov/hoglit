// Loads the module list of this repository. Like the generator, it opens the file by its path: the app is a program and
// no library, so its package has no door to import it from.
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadTsxFiles } from "../shared/load-app-code.ts";
import type { ListedModule } from "./choose-modules.ts";
import { MODULE_LIST } from "./plan-removal.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** Returns `MODULES`, the modules of the app. */
export async function loadModuleList(): Promise<readonly ListedModule[]> {
  loadTsxFiles(); // because the doors of the modules lead to such files
  const file: unknown = await import(pathToFileURL(join(ROOT, MODULE_LIST)).href);
  return (file as { readonly MODULES: readonly ListedModule[] }).MODULES; // because the compiler checks that file itself
}
