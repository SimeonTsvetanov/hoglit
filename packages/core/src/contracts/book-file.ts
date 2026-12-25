// The file of a book as the engines read it: a part at a time, wherever its bytes are kept.
import type { Result } from "./result.ts";

/**
 * Bytes in memory. `ArrayBuffer` is written out because a browser makes a picture or a font only from such bytes, and not
 * from memory that two threads share.
 */
export type Bytes = Uint8Array<ArrayBuffer>;

/**
 * A file that stays where it is, on the disk or in the browser's storage. An audiobook has hundreds of megabytes, so nobody
 * gets all of it at once: who reads a part holds that part, and lets it go when it is done with it.
 *
 * @example
 * // A `Blob`, which a picked file and a stored file both are. It rejects when its file was changed or removed.
 * const read: BookFile["read"] = async (from, to) => {
 *   try {
 *     return { ok: true, value: new Uint8Array(await blob.slice(from, to).arrayBuffer()) };
 *   } catch (cause) {
 *     return { ok: false, error: { code: "STORAGE_BLOCKED", cause } }; // or another code of the module that keeps it
 *   }
 * };
 * const file: BookFile = { size: blob.size, read };
 */
export interface BookFile {
  /** How many bytes it has. */
  readonly size: number;
  /**
   * Reads the bytes from `from` up to, but not including, `to`. They are fewer when the file ends earlier.
   *
   * When the file cannot be reached any more, it answers with a failure, in a code of the module that keeps the file. It
   * never rejects for that.
   */
  readonly read: (from: number, to: number) => Promise<Result<Bytes>>;
  /** Where it lies when it can stay there and be read again tomorrow. Missing for every file that has to be copied. */
  readonly place?: FilePlace | undefined;
}

/** A place on the device that the app may read from for good: in the folder that the reader has chosen for books. */
export interface FilePlace {
  /** An address of the page, from which it reads the file or a part of it. */
  readonly address: string;
  /** The size of the file. Another one tells that the file was changed. */
  readonly size: number;
}

/**
 * How many bytes at the beginning of a file every engine is shown, to say whether it knows them: 4 KB, read once.
 *
 * @remarks
 * Most formats are known by a mark in the first 70 bytes: EPUB from byte 30, MOBI at 60, PDF at 0. The rest is for
 * those that have to be looked into. The root of an FB2 comes after the first line of its XML. The files in a ZIP stand
 * there with their names, one after another, as far as 4 KB reach; its list of contents, at the end, is not read.
 */
export const FIRST_BYTES = 4096;
