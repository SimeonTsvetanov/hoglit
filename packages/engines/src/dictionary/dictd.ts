// The form of dictd, the server of dict.org: a list of the words (.index), each line with the place of its text in a number of
// 64 signs, and the texts (.dict or .dict.dz). Described in the manual page dictd(8).
import { type DictionaryFormat, findBeside, type ReadDictionary, stemOf } from "./format.ts";
import type { Entry } from "./index-file.ts";
import { type NamedFile, withoutGzip } from "./named-files.ts";
import { readPart } from "./unpack.ts";

const SIGNS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function readNumber(text: string): number {
  return Array.from(text).reduce((sum, sign) => {
    const value = SIGNS.indexOf(sign);
    if (value === -1) throw new Error(`"${sign}" stands in a number of the list.`);
    return sum * 64 + value;
  }, 0);
}

/** What the dictionary says of itself stands among the words, under names that begin so. */
const ABOUT_ITSELF = /^00-?database/i;

function readLines(text: string): readonly Entry[] {
  return text.split("\n").flatMap((line) => {
    const [word = "", from, bytes, original] = line.trimEnd().split("\t");
    if (from === undefined || bytes === undefined || ABOUT_ITSELF.test(word)) return [];
    return [{ word: original ?? word, from: readNumber(from), bytes: readNumber(bytes) }];
  });
}

async function readOne(
  files: readonly NamedFile[],
  list: NamedFile,
): Promise<ReadDictionary | undefined> {
  const texts = findBeside(files, list, [".dict", ".dict.dz"]);
  if (texts === undefined) return undefined;
  const unpacked = await withoutGzip(list);
  const lines = new TextDecoder().decode(await readPart(unpacked, 0, unpacked.size));
  return { name: stemOf(list.name), entries: readLines(lines), texts, types: "m" };
}

/** The form of dictd. */
export const dictd: DictionaryFormat = {
  read: async (files) => {
    const lists = files.filter(({ name }) => /\.index$/i.test(name));
    const read = await Promise.all(lists.map((file) => readOne(files, file)));
    return read.filter((one) => one !== undefined);
  },
};
