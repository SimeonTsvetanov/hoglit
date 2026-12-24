// The sounds in a ZIP, and the picture that lies beside them. Nothing is unpacked before somebody reads it.
import type { BookFile, Bytes, NamedFile, Result } from "@app/core/contracts";
import { type FileEntry, Reader, ZipReader } from "@zip.js/zip.js/lib/zip-core-custom.js";
import { failDamaged, failLocked, failTooLarge, failWith, UnreadableFile } from "./failures.ts";
import { SOUND_ENDING } from "./knows-sound.ts";
import { SOUND_LIMITS } from "./limits.ts";
import { unpackFile } from "./unpacked-file.ts";

/** What a ZIP holds for one book. */
export interface ZipOfSounds {
  readonly sounds: readonly NamedFile[];
  /** The picture that is most likely the cover. */
  readonly picture: NamedFile | undefined;
}

const READER_OPTIONS = {
  // As in engine.epub: the policy of the app lets no page start a worker from memory.
  useWebWorkers: false,
  strictness: "tolerant",
  maxAppendedDataSize: 65_535,
} as const;

/** The length of what stands before the name of a file. */
const HEADER_LENGTH = 30;
const STORED = 0;
const DEFLATED = 8;

/** Lets the zip package read the list. */
class PartReader extends Reader<BookFile> {
  readonly #file: BookFile;

  constructor(file: BookFile) {
    super(file);
    this.#file = file;
    this.size = file.size;
  }

  override async readUint8Array(from: number, length: number): Promise<Bytes> {
    const part =
      length > SOUND_LIMITS.listBytes
        ? failTooLarge(`The list of its files has ${String(length)} bytes.`)
        : await this.#file.read(from, Math.min(from + length, this.size));
    if (!part.ok) throw new UnreadableFile(part.error);
    return part.value;
  }
}

/** Lists what is in a ZIP. */
export async function openZip(file: BookFile): Promise<Result<ZipOfSounds>> {
  const entries: FileEntry[] = [];
  let count = 0; // of folders too, because a list can be long with them alone
  let bytes = 0;
  try {
    const zip = new ZipReader(new PartReader(file), READER_OPTIONS);
    for await (const entry of zip.getEntriesGenerator()) {
      count += 1;
      if (count > SOUND_LIMITS.fileCount) return failTooLarge("It holds too many files.");
      if (entry.directory || isHidden(entry.filename)) continue;
      if (entry.encrypted) return failLocked(`${entry.filename} asks for a password.`);
      bytes += entry.uncompressedSize;
      if (bytes > SOUND_LIMITS.fileBytes) return failTooLarge("Unpacked it is too large.");
      entries.push(entry);
    }
    const sounds = entries.filter(({ filename }) => SOUND_ENDING.test(filename));
    const picture = findPicture(entries);
    return {
      ok: true,
      value: {
        sounds: await Promise.all(sounds.map((entry) => openEntry(file, entry))),
        picture: picture && (await openEntry(file, picture)),
      },
    };
  } catch (cause) {
    return failWith(cause);
  }
}

/** A Mac puts a small file beside each of a ZIP, with the same ending and nothing in it that can be heard. */
function isHidden(path: string): boolean {
  return path.startsWith("__MACOSX/") || nameOf(path).startsWith(".");
}

const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

function findPicture(entries: readonly FileEntry[]): FileEntry | undefined {
  const pictures = entries.filter(
    ({ filename, uncompressedSize }) =>
      /\.(?:jpe?g|png|webp)$/i.test(filename) && uncompressedSize <= SOUND_LIMITS.tagBytes,
  );
  return pictures.find(({ filename }) => /cover|front/i.test(nameOf(filename))) ?? pictures[0];
}

/** Makes a file of one entry. Its name keeps the folder, because "CD 1" and "CD 2" can hold the same names. */
async function openEntry(file: BookFile, entry: FileEntry): Promise<NamedFile> {
  const { filename: name, offset, compressedSize, uncompressedSize, compressionMethod } = entry;
  const header = await file.read(offset, offset + HEADER_LENGTH);
  if (!header.ok) throw new UnreadableFile(header.error);
  const view = new DataView(header.value.buffer, header.value.byteOffset, header.value.byteLength);
  const from = offset + HEADER_LENGTH + view.getUint16(26, true) + view.getUint16(28, true);
  const packed: BookFile = {
    size: compressedSize,
    read: (start, end) => file.read(from + start, from + Math.min(end, compressedSize)),
  };
  if (compressionMethod === STORED) return { name, ...packed };
  if (compressionMethod === DEFLATED) return { name, ...unpackFile(packed, uncompressedSize) };
  return { name, size: uncompressedSize, read: () => Promise.resolve(failPacking(name)) };
}

const failPacking = (name: string): Result<never> =>
  failDamaged(`${name} is packed in a way that no browser unpacks.`);
