// A repository of a few made-up files, for the tests of drafts: no disk, so nothing can be written by mistake.
import type { RepositoryFiles } from "../draft.ts";

/** Makes the files a draft can read: path from the root → text. */
export function madeUpFiles(texts: Readonly<Record<string, string>>): RepositoryFiles {
  const paths = Object.keys(texts);
  return {
    exists: (path) => paths.some((known) => known === path || known.startsWith(`${path}/`)),
    read: (path) => texts[path] ?? "",
    list: (folder) =>
      paths
        .filter((path) => path.startsWith(`${folder}/`))
        .map((path) => path.slice(folder.length + 1)),
  };
}
