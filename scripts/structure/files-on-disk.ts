// Reads the files of the repository, for every command that checks or writes them. No other file here touches the disk.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isSourcePath } from "./paths.ts";
import type { FileTexts } from "./repository.ts";

/**
 * Folders that hold nothing we wrote: installed packages, results of a build, Git's own data.
 *
 * @remarks
 * Each of them is also in `.gitignore` (or is Git's). A folder that is committed must never stand here, because
 * code inside it would escape every rule.
 */
export const SKIPPED_FOLDERS: ReadonlySet<string> = new Set([
  ".forge",
  ".git",
  ".tsbuild",
  ".wrangler",
  "coverage",
  "dist",
  "node_modules",
  "test-results",
]);

/** The other files that say something about our code: data, documents, and settings with comments. */
const READ_AS_TEXT = /\.(jsonc?|md|sql|ya?ml)$/;

/**
 * Returns the text of every source, data, settings and Markdown file below a folder, by its path from that folder.
 *
 * @throws {@link ExpectedFailure} when it meets a symbolic link.
 */
export function readTexts(root: string): FileTexts {
  return new Map(
    listPaths(root)
      .filter((path) => isSourcePath(path) || READ_AS_TEXT.test(path))
      .map((path) => [path, readFileSync(join(root, path), "utf8")]),
  );
}

/**
 * Returns the path of every file below a folder, pictures too.
 *
 * @throws {@link ExpectedFailure} when it meets a symbolic link.
 */
export function listPaths(root: string): readonly string[] {
  // Sorted, because each system lists a folder in its own order and a report must not depend on it.
  return [...listFiles(root, "")].sort();
}

function listFiles(root: string, folder: string): readonly string[] {
  return readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    if (SKIPPED_FOLDERS.has(entry.name)) return [];
    const path = folder === "" ? entry.name : `${folder}/${entry.name}`;
    if (entry.isSymbolicLink()) {
      // Through a link, a file of one layer could pose as a file of another.
      throw new ExpectedFailure(
        `${path} is a symbolic link, so nobody can say which layer it is in: remove it`,
      );
    }
    return entry.isDirectory() ? listFiles(root, path) : [path];
  });
}
