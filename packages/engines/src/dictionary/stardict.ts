// StarDict, the form of most free dictionaries: a file that describes the others (.ifo), the list of the words (.idx), other
// words that lead to one of them (.syn), and the texts (.dict or .dict.dz). Described in `StarDictFileFormat` of the program.
import type { Bytes } from "@app/core/contracts";
import { type DictionaryFormat, findBeside, type ReadDictionary, stemOf } from "./format.ts";
import type { Entry } from "./index-file.ts";
import { type NamedFile, withoutGzip } from "./named-files.ts";
import { readPart } from "./unpack.ts";

/** Reads all of a file that may be packed. */
async function readAll(file: NamedFile): Promise<Bytes> {
  const unpacked = await withoutGzip(file);
  return readPart(unpacked, 0, unpacked.size);
}

/** Goes through a list in which each word ends with a zero and is followed by `size` bytes. */
function* wordsIn(list: Bytes, size: number): Generator<readonly [word: string, at: number]> {
  const decoder = new TextDecoder();
  let at = 0;
  while (at < list.length) {
    const end = list.indexOf(0, at);
    if (end === -1 || end + 1 + size > list.length) throw new Error("The list of words is cut.");
    yield [decoder.decode(list.subarray(at, end)), end + 1];
    at = end + 1 + size;
  }
}

function readWords(list: Bytes, hasLongNumbers: boolean): readonly Entry[] {
  const view = new DataView(list.buffer, list.byteOffset, list.length);
  const wide = hasLongNumbers ? 8 : 4;
  return [...wordsIn(list, wide + 4)].map(([word, at]) => ({
    word,
    // More than four thousand million letters no dictionary of ours has: the first half of a long number is zero.
    from: view.getUint32(at + wide - 4),
    bytes: view.getUint32(at + wide),
  }));
}

/** Another word has only the number of the one that it leads to. */
function readOtherWords(list: Bytes, words: readonly Entry[]): readonly Entry[] {
  const view = new DataView(list.buffer, list.byteOffset, list.length);
  return [...wordsIn(list, 4)].flatMap(([word, at]) => {
    const of = words[view.getUint32(at)];
    return of === undefined ? [] : [{ ...of, word, headword: of.word }];
  });
}

/** Reads the lines "key=value". */
function readFields(text: string): ReadonlyMap<string, string> {
  return new Map(
    text.split(/\r?\n/).flatMap((line) => {
      const at = line.indexOf("=");
      return at === -1 ? [] : [[line.slice(0, at).trim(), line.slice(at + 1).trim()] as const];
    }),
  );
}

async function readOne(
  files: readonly NamedFile[],
  about: NamedFile,
): Promise<ReadDictionary | undefined> {
  const fields = readFields(new TextDecoder().decode(await readAll(about)));
  const list = findBeside(files, about, [".idx", ".idx.gz"]);
  const texts = findBeside(files, about, [".dict", ".dict.dz"]);
  if (list === undefined || texts === undefined) return undefined;
  const words = readWords(await readAll(list), fields.get("idxoffsetbits") === "64");
  const others = findBeside(files, about, [".syn", ".syn.dz"]);
  const entries =
    others === undefined ? words : [...words, ...readOtherWords(await readAll(others), words)];
  const name = fields.get("bookname") ?? "";
  const types = fields.get("sametypesequence") ?? "";
  return { name: name === "" ? stemOf(about.name) : name, entries, texts, types };
}

/** The form of StarDict. */
export const starDict: DictionaryFormat = {
  read: async (files) => {
    const about = files.filter(({ name }) => /\.ifo$/i.test(name));
    const read = await Promise.all(about.map((file) => readOne(files, file)));
    return read.filter((one) => one !== undefined);
  },
};
