// Judges the folder of a copied library: is each original what its author wrote, and is each file that the app uses that
// original with our changes and nothing else? Texts in, values out: main.ts reads and writes.
import { createHash } from "node:crypto";
import { posix } from "node:path";
import { parseCopiedLibrary, SOURCE_FILE, type CopiedLibrary } from "../shared/copied-library.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { applyChanges, parseChanges } from "./changes.ts";

/** The files of one copied library: path from its folder → text. */
export type LibraryFiles = ReadonlyMap<string, string>;

/** Our changes, in the folder of the library. */
const CHANGES_FILE = "CHANGES.md";
/** The folder with the untouched files, in the folder of the library. */
const ORIGINALS = "original";

/**
 * Returns the files that the app uses, made anew from the originals and our changes: path from the folder → text. One that
 * its author keeps in a folder stays in it, because his files import each other by their paths.
 *
 * @throws {@link ExpectedFailure} when an original is not what its author wrote, or when a change does not fit.
 */
export function makeUsedFiles(files: LibraryFiles): LibraryFiles {
  const library = parseCopiedLibrary(textOf(SOURCE_FILE, files), SOURCE_FILE);
  refuseTouchedOriginals(library, files);
  const names = [...library.originals.keys()]
    .filter((path) => path.startsWith(`${ORIGINALS}/`))
    .map((path) => posix.relative(ORIGINALS, path));
  // One that we use as it is has no changes, and no second copy either: its files stand beside its README.
  const places = names.length === 0 ? [] : parseChanges(textOf(CHANGES_FILE, files));
  const lost = places.find(({ file }) => !names.includes(file));
  if (lost !== undefined) {
    throw new ExpectedFailure(
      `${CHANGES_FILE}: ${lost.change} changes ${lost.file}, which is no original. There are ${names.join(", ")}.`,
    );
  }
  return new Map(
    names.map((name) => {
      const own = places.filter(({ file }) => file === name);
      const text = textOf(posix.join(ORIGINALS, name), files);
      return [name, `${writeHeader(name, library)}${applyChanges(text, own)}`];
    }),
  );
}

/**
 * Returns what is wrong in the folder, one sentence each; none when it is as it should be.
 *
 * @throws {@link ExpectedFailure} for the same reasons as {@link makeUsedFiles}.
 */
export function findProblems(files: LibraryFiles): readonly string[] {
  const used = makeUsedFiles(files);
  const { originals } = parseCopiedLibrary(textOf(SOURCE_FILE, files), SOURCE_FILE);
  const stale = [...used]
    .filter(([name, text]) => files.get(name) !== text)
    .map(
      ([name]) =>
        `${name} is not its original with the changes of ${CHANGES_FILE}. Write what you want to change there, then run ` +
        "`pnpm copied:write`.",
    );
  // Lint, size and TSDoc leave every .js file here alone, so code of ours could hide in one.
  const strangers = [...files.keys()]
    .filter((path) => path.endsWith(".js") && !used.has(path) && !originals.has(path))
    .map(
      (path) =>
        `${path} is no file of the copied library. Write our own code in TypeScript, or add the original to ${SOURCE_FILE}.`,
    );
  return [...stale, ...strangers];
}

/** Returns the id that Git gives to the bytes of a file. The repository of the author shows the same one. */
export function gitIdOf(text: string): string {
  const bytes = Buffer.from(text);
  return createHash("sha1")
    .update(`blob ${String(bytes.length)}\0`)
    .update(bytes)
    .digest("hex");
}

function refuseTouchedOriginals(
  { name, version, originals }: CopiedLibrary,
  files: LibraryFiles,
): void {
  for (const [path, id] of originals) {
    if (gitIdOf(textOf(path, files)) === id) continue;
    throw new ExpectedFailure(
      `${path} is not the file of ${name} at commit ${version}. Bring it back from git; our changes stand in ` +
        `${CHANGES_FILE}. For a newer commit, follow the README.md beside it.`,
    );
  }
}

function textOf(path: string, files: LibraryFiles): string {
  const text = files.get(path);
  if (text === undefined) {
    throw new ExpectedFailure(
      `there is no ${path} in the folder of the copied library: bring it back from git`,
    );
  }
  return text;
}

function writeHeader(file: string, { name, version, licence }: CopiedLibrary): string {
  return (
    `// Written by \`pnpm copied:write\` from ${ORIGINALS}/${file} and ${CHANGES_FILE}: change that, not this file.\n` +
    `// ${name} at commit ${version}, ${licence}: LICENSE\n`
  );
}
