// A dictionary that lies on the device, opened to look words up in it.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { type DictionaryFile, readForm } from "./add-dictionary.ts";
import { findPieces, readPacked, readPlain, type Texts } from "./dictzip.ts";
import { failDamaged } from "./failures.ts";
import { findEntries } from "./index-file.ts";
import type { Line } from "./lines.ts";
import { readMeaning } from "./read-meaning.ts";
import { readPart, UnreadableFile } from "./unpack.ts";

/** What a dictionary says of a word. */
export interface Meaning {
  /** The word as the dictionary writes it. */
  readonly headword: string;
  readonly lines: readonly Line[];
}

/** A dictionary that is open. It keeps only the list of its words in the memory. */
export interface OpenDictionary {
  /**
   * Looks for the forms of a word, one after another, and answers with the meanings of the first one that is there.
   *
   * @param forms - Folded as `foldText` does it: `formsToTry` of `core.lookup` gives them.
   */
  readonly find: (forms: readonly string[]) => Promise<Result<readonly Meaning[]>>;
}

/** Longer texts are cut: a million letters would stop the app, and nobody reads them. */
const MOST_BYTES_OF_ONE = 300_000;

/** So many words that are written alike are shown at most. */
const MOST_ALIKE = 12;

/** Opens a file that `readDictionaries` has made. */
export async function openDictionary(
  file: BookFile,
  { indexBytes, form }: DictionaryFile,
): Promise<Result<OpenDictionary>> {
  try {
    const list = await readPart(file, 0, indexBytes);
    const { types, isInPieces } = readForm(form);
    const texts = await openTexts(behind(file, indexBytes), isInPieces);
    return {
      ok: true,
      value: {
        find: (forms) => answer(() => findFirst({ list, texts, types }, forms)),
      },
    };
  } catch (cause) {
    return failWith(cause);
  }
}

/** The part of a file from a place on, as a file. */
function behind(file: BookFile, begin: number): BookFile {
  return {
    size: file.size - begin,
    read: (from, to) => file.read(begin + from, begin + to),
  };
}

async function openTexts(file: BookFile, isInPieces: boolean): Promise<Texts> {
  if (!isInPieces) return readPlain(file);
  const pieces = await findPieces(file);
  if (pieces === undefined) throw new Error("The texts are not packed as they were.");
  return readPacked(file, pieces);
}

interface Opened {
  readonly list: Bytes;
  readonly texts: Texts;
  readonly types: string;
}

async function findFirst(
  { list, texts, types }: Opened,
  forms: readonly string[],
): Promise<readonly Meaning[]> {
  for (const form of forms) {
    const entries = findEntries(list, form).slice(0, MOST_ALIKE);
    const meanings: Meaning[] = [];
    for (const { word, headword = word, from, bytes } of entries) {
      const text = await texts.read(from, Math.min(bytes, MOST_BYTES_OF_ONE));
      meanings.push({ headword, lines: readMeaning(text, types) });
    }
    const written = meanings.filter(({ lines }) => lines.length > 0);
    if (written.length > 0) return written;
  }
  return [];
}

async function answer<Value>(work: () => Promise<Value>): Promise<Result<Value>> {
  try {
    return { ok: true, value: await work() };
  } catch (cause) {
    return failWith(cause);
  }
}

function failWith(cause: unknown): Result<never> {
  return cause instanceof UnreadableFile ? { ok: false, error: cause.failure } : failDamaged(cause);
}
