// What a folder on the shelf holds besides its record: exactly one sample, in one of four forms.
import { openFolder, type Files } from "./files.ts";
import type { SHELF_NAMES } from "./names.ts";
import { packBook } from "./pack-book.ts";

/** The record of a sample, in its folder. */
export const RECORD_FILE = "record.json";
/** The folder of a book that we pack: its files as they are in the archive. */
export const UNPACKED_BOOK = "book";

/** What a sample is. The lists of names are ordered by it. */
export type SampleKind = keyof typeof SHELF_NAMES;

/** The four forms, as the only file or folder beside the record. */
const KINDS: ReadonlyMap<string, SampleKind> = new Map([
  ["book.epub", "book"], // packed by somebody else
  [`${UNPACKED_BOOK}/`, "book"],
  ["text.txt", "text"],
  ["marked.txt", "marked"],
]);

/** Returns what a sample is made of: each file but the record, and the folder of a book as one. */
export function listForms(files: Files): readonly string[] {
  const names = [...files.keys()].filter((path) => path !== RECORD_FILE);
  return [
    ...new Set(
      names.map((path) => (path.startsWith(`${UNPACKED_BOOK}/`) ? `${UNPACKED_BOOK}/` : path)),
    ),
  ];
}

/**
 * Returns what the sample in a folder is.
 *
 * @param files - The files of its folder.
 * @returns `undefined` when the folder does not hold one sample in one of the four forms, and nothing else.
 */
export function kindOf(files: Files): SampleKind | undefined {
  const [form, ...others] = listForms(files);
  return form === undefined || others.length > 0 ? undefined : KINDS.get(form);
}

/**
 * Returns the sample in a folder as a file: a book packed, a text as it is.
 *
 * @param files - The files of its folder.
 * @returns `undefined` when {@link kindOf} finds none.
 */
export function takeSample(files: Files): Uint8Array<ArrayBuffer> | undefined {
  if (kindOf(files) === undefined) return undefined;
  const [form = ""] = listForms(files);
  return files.get(form) ?? packBook(openFolder(files, UNPACKED_BOOK));
}
