// The files that the reader has given, with those in a ZIP taken out of it: a dictionary has three or four, and lies in a ZIP
// mostly.
import type { BookFile, Bytes } from "@app/core/contracts";
import { type FileEntry, Reader, ZipReader } from "@zip.js/zip.js/lib/zip-core-custom.js";
import { MOST_BYTES, readPart, streamOf, unpackToBlob } from "./unpack.ts";

/** A file with its name. */
export interface NamedFile extends BookFile {
  readonly name: string;
}

/** Makes a file of a `Blob`. */
export function fileOf(name: string, blob: Blob): NamedFile {
  return {
    name,
    size: blob.size,
    read: async (from, to) => ({
      ok: true,
      value: new Uint8Array(await blob.slice(from, to).arrayBuffer()),
    }),
  };
}

/** Unpacks a file when it is a gzip, and gives it back as it is when it is none. */
export async function withoutGzip(file: NamedFile): Promise<NamedFile> {
  const [first, second] = await readPart(file, 0, 2);
  if (first !== 0x1f || second !== 0x8b) return file;
  return fileOf(file.name, await unpackToBlob(streamOf(file), "gzip"));
}

/** Lets the zip package read a file part by part. */
class PartReader extends Reader<BookFile> {
  readonly #file: BookFile;

  constructor(file: BookFile) {
    super(file);
    this.#file = file;
    this.size = file.size;
  }

  override readUint8Array(from: number, length: number): Promise<Bytes> {
    return readPart(this.#file, from, Math.min(from + length, this.size));
  }
}

/** As in engine.epub: the policy of the app lets no page start a worker from memory. */
const READER_OPTIONS = { useWebWorkers: false, strictness: "tolerant" } as const;

/** The endings of the files that a dictionary can have. A ZIP can hold pictures and a manual too. */
const PART_OF_DICTIONARY = /\.(?:ifo|idx|idx\.gz|syn|syn\.dz|index|dict|dict\.dz)$/i;

/** So many files are looked at in one ZIP. */
const MOST_FILES = 5000;

/** Returns the files that can belong to a dictionary, those in a ZIP unpacked. */
export async function listNamedFiles(given: readonly NamedFile[]): Promise<readonly NamedFile[]> {
  const lists = given.map(async (file) => {
    const [p, k] = await readPart(file, 0, 2);
    return p === 0x50 && k === 0x4b ? openZip(file) : [file];
  });
  return (await Promise.all(lists)).flat();
}

async function openZip(file: NamedFile): Promise<readonly NamedFile[]> {
  const zip = new ZipReader(new PartReader(file), READER_OPTIONS);
  const found: NamedFile[] = [];
  let [count, bytes] = [0, 0];
  for await (const entry of zip.getEntriesGenerator()) {
    count += 1;
    if (count > MOST_FILES) throw new Error("The ZIP holds too many files.");
    if (entry.directory || !PART_OF_DICTIONARY.test(entry.filename)) continue;
    if (entry.encrypted) throw new Error("The ZIP asks for a password.");
    bytes += entry.uncompressedSize;
    if (bytes > MOST_BYTES) throw new Error("Unpacked it is too large.");
    found.push(await unpackEntry(entry));
  }
  return found;
}

/** The zip package stops as soon as more comes out than the list says, and that is within the limit. */
async function unpackEntry(entry: FileEntry): Promise<NamedFile> {
  return fileOf(entry.filename, new Blob([await entry.arrayBuffer()]));
}
