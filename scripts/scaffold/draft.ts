// What a scaffold command makes before anything is written: the whole change as data. So every reason to refuse is
// found while the repository is still untouched, and a test can look at a draft without a disk.
import { posix } from "node:path";

/** A change of the repository: new files, and lines added to files that exist. */
export interface Draft {
  /** What it is a draft of: `feature.notes`, `storage-step add-word`. The same words stand in each of its TODOs. */
  readonly name: string;
  /** The files to create: path from the root → text. */
  readonly newFiles: Readonly<Record<string, string>>;
  /** The files that get a line: path from the root → the whole new text. */
  readonly changedFiles: Readonly<Record<string, string>>;
  /** What the author has to know beyond the TODOs, in one or two sentences. */
  readonly note?: string | undefined;
}

/** The files a draft is made from. Every path starts at the root of the repository and uses `/`. */
export interface RepositoryFiles {
  /** Says whether there is a file or a folder at the path. */
  readonly exists: (path: string) => boolean;
  /** Returns the text of a file, and throws an `ExpectedFailure` when there is none. */
  readonly read: (path: string) => string;
  /** Returns the names in a folder, in no promised order. */
  readonly list: (folder: string) => readonly string[];
}

/** Returns the path with which a file of one folder imports another file: "./list.ts", "../step.ts". */
export function relativeImport(fromFolder: string, path: string): string {
  const relative = posix.relative(fromFolder, path);
  return relative.startsWith(".") ? relative : `./${relative}`;
}
