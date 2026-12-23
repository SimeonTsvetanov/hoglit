// The names a scaffold command is given, and the names it makes from them.
import { ExpectedFailure } from "../shared/expected-failure.ts";

/**
 * Small letters and digits, words with a hyphen between them. It becomes a file, so it has to look the same everywhere.
 */
const PLAIN_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/**
 * Returns the name unchanged when a file can have it.
 *
 * @throws {@link ExpectedFailure} when it cannot.
 */
export function checkName(name: string): string {
  if (PLAIN_NAME.test(name)) return name;
  throw new ExpectedFailure(
    `"${name}" cannot be the name of a file here: write small letters and digits, begin with a letter, and put a ` +
      "hyphen between two words, like add-word.",
  );
}

/**
 * Joins the words of a name the way a variable is written: `feature.notes` → `featureNotes`, `add-word` → `addWord`.
 */
export function toCamelCase(name: string): string {
  return name.replace(/[.-](.)/g, (_, first: string) => first.toUpperCase());
}

/** Like {@link toCamelCase}, with a capital at the start: `indexed-db` → `IndexedDb`. */
export function toPascalCase(name: string): string {
  return toCamelCase(`-${name}`);
}
