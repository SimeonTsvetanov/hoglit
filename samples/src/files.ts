// The files of one folder, read into memory. A book on the shelf is such a folder, and so is the shelf itself.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/** Files by their path inside a folder, written with "/": `book/EPUB/package.opf`. */
export type Files = ReadonlyMap<string, Uint8Array<ArrayBuffer>>;

/** The folder `samples/`. */
const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
/** What macOS writes into every folder it shows. Git ignores it, so it is the only hidden file that may be overlooked. */
const FOLDER_VIEW = ".DS_Store";

/**
 * Returns the path of every file in a folder of this package, hidden ones too, as they stand in that folder.
 *
 * @param folder - Its path inside `samples/`: `shelf/alice`.
 * @returns The paths in the order of their letters, so that a book packed from them is the same on every computer.
 */
export function listPaths(folder: string): readonly string[] {
  const root = join(PACKAGE, folder);
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== FOLDER_VIEW)
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .sort(compareLetters);
}

/** Reads every file that {@link listPaths} finds in a folder of this package. */
export function readFolder(folder: string): Files {
  return new Map(
    listPaths(folder).map((path) => [
      path,
      new Uint8Array(readFileSync(join(PACKAGE, folder, path))),
    ]),
  );
}

/** Returns the files of a folder inside these, with paths that begin there. */
export function openFolder(files: Files, folder: string): Files {
  const start = `${folder}/`;
  return new Map(
    [...files]
      .filter(([path]) => path.startsWith(start))
      .map(([path, bytes]) => [path.slice(start.length), bytes]),
  );
}

/** Compares the letters by their numbers: the order of a language can differ between two computers. */
function compareLetters(one: string, other: string): number {
  return one < other ? -1 : 1;
}
