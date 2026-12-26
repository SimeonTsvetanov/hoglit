// Turns the files that a reader gives into one file of our own for each dictionary: first the list of its words, then its texts
// as they came. So a dictionary is one file on the device, like a book.
import type { Result } from "@app/core/contracts";
import { dictd } from "./dictd.ts";
import { findPieces } from "./dictzip.ts";
import { failNotTaken } from "./failures.ts";
import type { DictionaryFormat, ReadDictionary } from "./format.ts";
import { countWordsIn, writeIndex } from "./index-file.ts";
import { listNamedFiles, type NamedFile, withoutGzip } from "./named-files.ts";
import { starDict } from "./stardict.ts";
import { streamOf, UnreadableFile, unpackToBlob } from "./unpack.ts";

/** Every form that is known. A new one is another line here. */
const FORMATS: readonly DictionaryFormat[] = [starDict, dictd];

/** What has to be known of a file of ours to read it again. */
export interface DictionaryFile {
  /** Where the list of the words ends and the texts begin. */
  readonly indexBytes: number;
  /** How the texts are written and packed. Only this engine reads it. */
  readonly form: string;
}

/** A dictionary that can be kept. */
export interface NewDictionary extends DictionaryFile {
  readonly name: string;
  readonly wordCount: number;
  readonly file: Blob;
}

/**
 * Reads every dictionary out of the given files.
 *
 * @returns `DICTIONARY_NOT_TAKEN` when none of them is one that can be read, or when one is broken.
 */
export async function readDictionaries(
  given: readonly NamedFile[],
): Promise<Result<readonly NewDictionary[]>> {
  const names = given.map(({ name }) => name);
  try {
    const files = await listNamedFiles(given);
    const read = await Promise.all(FORMATS.map((format) => format.read(files)));
    const found = await Promise.all(read.flat().map(packTogether));
    const good = found.filter(({ wordCount }) => wordCount > 0);
    return good.length > 0 ? { ok: true, value: good } : failNotTaken(names, "No dictionary");
  } catch (cause) {
    if (cause instanceof UnreadableFile) return { ok: false, error: cause.failure };
    return failNotTaken(names, cause);
  }
}

async function packTogether({
  name,
  entries,
  texts,
  types,
}: ReadDictionary): Promise<NewDictionary> {
  const list = writeIndex(entries);
  const isInPieces = (await findPieces(texts)) !== undefined;
  // Texts that are packed as a whole could only be read from their beginning, so they are unpacked now.
  const readable = isInPieces ? texts : await withoutGzip(texts);
  const file = new Blob([list, await unpackToBlob(streamOf(readable), undefined)]);
  return {
    name,
    wordCount: countWordsIn(list),
    file,
    indexBytes: list.length,
    form: writeForm({ types, isInPieces }),
  };
}

/** How the texts are written and packed. */
interface Form {
  readonly types: string;
  readonly isInPieces: boolean;
}

/** A form as it is kept: the letters of StarDict, or "each" when every text names its own, and how they are packed. */
function writeForm({ types, isInPieces }: Form): string {
  return `${types === "" ? "each" : types}.${isInPieces ? "pieces" : "plain"}`;
}

/** Reads a form that was kept. */
export function readForm(form: string): Form {
  const [types = "", packing] = form.split(".");
  return { types: types === "each" ? "" : types, isInPieces: packing === "pieces" };
}
