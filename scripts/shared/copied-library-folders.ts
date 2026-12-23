// Reads the folders of the copied libraries from the disk, for the command that writes them and the check of the licences.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import {
  COPIED_LIBRARIES,
  parseCopiedLibrary,
  SOURCE_FILE,
  type CopiedLibrary,
} from "./copied-library.ts";
import { ExpectedFailure } from "./expected-failure.ts";

/** Returns the folder of every copied library, from the root of the repository. There may be none. */
export function listLibraryFolders(root: string): readonly string[] {
  if (!existsSync(join(root, COPIED_LIBRARIES))) return [];
  return readdirSync(join(root, COPIED_LIBRARIES), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => `${COPIED_LIBRARIES}/${name}`)
    .sort(); // because each system lists a folder in its own order
}

/**
 * Returns where every copied library comes from.
 *
 * @throws {@link ExpectedFailure} when one does not say it, or says it in another shape.
 */
export function readCopiedLibraries(root: string): readonly CopiedLibrary[] {
  return listLibraryFolders(root).map((folder) => {
    const path = `${folder}/${SOURCE_FILE}`;
    const file = join(root, path);
    if (!existsSync(file)) {
      throw new ExpectedFailure(`there is no ${path}: write it like the one of foliate-js`);
    }
    return parseCopiedLibrary(readFileSync(file, "utf8"), path);
  });
}

/** Returns the text of every file in a folder, by its path from that folder. */
export function readLibraryFiles(folder: string): ReadonlyMap<string, string> {
  return new Map(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map(({ parentPath, name }) => join(parentPath, name))
      .map((path) => [relative(folder, path).split(sep).join("/"), readFileSync(path, "utf8")]),
  );
}
