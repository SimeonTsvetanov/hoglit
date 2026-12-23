// Reads the files the structure check looks at. The only file here that touches the disk.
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
const SKIPPED_FOLDERS: ReadonlySet<string> = new Set([
  ".forge",
  ".git",
  ".tsbuild",
  ".wrangler",
  "coverage",
  "dist",
  "node_modules",
  "test-results",
]);

/**
 * Returns the text of every source, JSON and Markdown file below a folder, by its path from that folder.
 *
 * @throws {@link ExpectedFailure} when it meets a symbolic link.
 */
export function readTexts(root: string): FileTexts {
  return new Map(
    listFiles(root, "")
      .filter((path) => isSourcePath(path) || /\.(json|md)$/.test(path))
      // Sorted, because each system lists a folder in its own order and the report must not depend on it.
      .sort()
      .map((path) => [path, readFileSync(join(root, path), "utf8")]),
  );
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
