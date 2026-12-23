// Reads a ZIP file back, for the tests of the shelf. It follows the directory at the end, as every reader has to, and shares
// nothing with zip.ts, so that one mistake cannot stand in both. It is no pattern for the app: it trusts what it reads.
import { crc32, inflateRawSync } from "node:zlib";

/** One file of an archive, unpacked. */
export interface UnpackedFile {
  readonly path: string;
  readonly bytes: Uint8Array;
  /** Whether it was packed as it is. */
  readonly isStored: boolean;
  /** The size that the archive says it has. */
  readonly claimedSize: number;
}

/**
 * Returns the files of an archive in the order of its directory.
 *
 * @throws {@link Error} when the directory is missing or a file does not fit its checksum.
 */
export function readZip(archive: Uint8Array): readonly UnpackedFile[] {
  const zip = Buffer.from(archive);
  const end = zip.lastIndexOf("PK\u0005\u0006", undefined, "latin1");
  if (end === -1) throw new Error("The archive has no directory.");
  const files: UnpackedFile[] = [];
  let entry = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    files.push(unpack(zip, entry));
    entry +=
      46 +
      zip.readUInt16LE(entry + 28) +
      zip.readUInt16LE(entry + 30) +
      zip.readUInt16LE(entry + 32);
  }
  return files;
}

/** Returns the text of a file in a book. */
export function readPage(archive: Uint8Array, path: string): string {
  const file = readZip(archive).find((one) => one.path === path);
  if (file === undefined) throw new Error(`The archive holds no ${path}.`);
  return new TextDecoder().decode(file.bytes);
}

function unpack(zip: Buffer, entry: number): UnpackedFile {
  const start = zip.readUInt32LE(entry + 42);
  const path = readName(zip, entry + 46, zip.readUInt16LE(entry + 28));
  const inFront = readName(zip, start + 30, zip.readUInt16LE(start + 26));
  if (path !== inFront) throw new Error(`${path} is called ${inFront} in front of the file.`);
  const data = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
  const packed = zip.subarray(data, data + zip.readUInt32LE(entry + 20));
  const isStored = zip.readUInt16LE(entry + 10) === 0;
  const bytes = isStored ? packed : inflateRawSync(packed);
  if (crc32(bytes) !== zip.readUInt32LE(entry + 16)) {
    throw new Error(`${path} does not fit its checksum.`);
  }
  return { path, bytes, isStored, claimedSize: zip.readUInt32LE(entry + 24) };
}

function readName(zip: Buffer, start: number, length: number): string {
  return zip.toString("utf8", start, start + length);
}
