// Copied libraries: code of others that no package brings, so it lies in our own tree. Each has a folder with its untouched
// files, our changes, and the files that the app uses (packages/engines/src/vendor/foliate-js/README.md).
import { isObject, parseObject, unusable } from "./json.ts";

/** The folder of all copied libraries. Lint, Prettier and Git name it once more in their own settings. */
export const COPIED_LIBRARIES = "packages/engines/src/vendor";

/** The file in the folder of a copied library that says where it comes from. */
export const SOURCE_FILE = "source.json";

/** Where a copied library comes from: what stands in its {@link SOURCE_FILE}. */
export interface CopiedLibrary {
  readonly name: string;
  /** The commit it was copied from. */
  readonly version: string;
  readonly licence: string;
  /** Each file that is as its author wrote it, by its path from the folder → the id that Git gives to its bytes. */
  readonly originals: ReadonlyMap<string, string>;
}

const COPIED_LIBRARY_FILE = new RegExp(`^${COPIED_LIBRARIES}/[^/]+/.+\\.js$`);

/**
 * Says whether a file holds the code of others: every `.js` file in the folder of a copied library. The rules on how our
 * code is written leave it alone. What we add there is written in TypeScript or Markdown and obeys them. So does a file
 * beside these folders, because `scripts/copied-libraries/` looks only into them.
 */
export function isCopiedLibraryFile(path: string): boolean {
  return COPIED_LIBRARY_FILE.test(path);
}

/**
 * Returns what a {@link SOURCE_FILE} says.
 *
 * @param text - The text of the file.
 * @param path - Its path, for the message when it cannot be used.
 * @throws ExpectedFailure when a field is missing or has another shape.
 */
export function parseCopiedLibrary(text: string, path: string): CopiedLibrary {
  const source = { name: path, nextStep: "write it like the one of foliate-js" };
  const { name, version, license, originals } = parseObject(text, source);
  const ids = isObject(originals) ? Object.entries(originals) : [];
  const areTexts =
    typeof name === "string" && typeof version === "string" && typeof license === "string";
  if (!areTexts || ids.length === 0 || !ids.every(hasText)) {
    throw unusable(source, 'needs the texts "name", "version" and "license", and "originals"');
  }
  return { name, version, licence: license, originals: new Map(ids) };
}

function hasText(entry: readonly [string, unknown]): entry is [string, string] {
  return typeof entry[1] === "string";
}
