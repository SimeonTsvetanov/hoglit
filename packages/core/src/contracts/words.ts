// The word files of a module: every text it shows, one file per language. No component holds a text (docs/PLAN.md §3).
import type { AppLanguage } from "./errors.ts";

/** The texts of one module in one language: a flat object, key → text. */
// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style -- the compiler reads no keys out of Readonly<Record<…>>
export type WordFile<Key extends string = string> = { readonly [Name in Key]: string };

/**
 * Loads the word files of one module, each when its language is first needed: a reader never downloads the texts of a
 * language that nobody chose.
 *
 * The object itself is also the name under which `shell.words` keeps what it has loaded, so a module defines each only once. The
 * manifest names one; a module with many texts for a rare screen has a second one, which `useLaterWords` loads.
 */
export type WordFiles<Key extends string = string> = Readonly<
  Record<AppLanguage, () => Promise<{ readonly default: WordFile<Key> }>>
>;

/**
 * Names the word files of a module. A missing language, or a text that one language lacks, does not compile.
 *
 * The result goes into the manifest, under `words`: the shell then loads the texts together with the code.
 *
 * @example
 * // words.ts, beside the manifest
 * export const notesWords = defineWords({
 *   en: () => import("./words/en.json"),
 *   bg: () => import("./words/bg.json"),
 * });
 */
export function defineWords<Key extends string>(files: WordFiles<Key>): WordFiles<Key> {
  return files;
}
