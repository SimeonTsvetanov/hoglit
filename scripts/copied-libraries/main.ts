// `pnpm copied:write`: writes the files of each copied library that the app uses, from the untouched ones and our changes.
// `pnpm test` is red when somebody forgot it. How to change something or take a newer commit: the README.md of the library.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { listLibraryFolders, readLibraryFiles } from "../shared/copied-library-folders.ts";
import { endWith } from "../shared/expected-failure.ts";
import { makeUsedFiles } from "./library-files.ts";

try {
  const root = process.cwd();
  for (const folder of listLibraryFolders(root)) {
    const used = makeUsedFiles(readLibraryFiles(join(root, folder)));
    for (const [path, text] of used) {
      const file = join(root, folder, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
    }
    process.stdout.write(`copied:write: ${folder}: ${[...used.keys()].join(", ")}\n`);
  }
} catch (error) {
  endWith(error);
}
