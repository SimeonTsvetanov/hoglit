// How a file is copied onto the device, whatever keeps it there. In a browser it runs in a worker, because the writing
// and the fingerprint would hold up the page. A new body writes only a `FileFolder`.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { attempt, FULL_DISK_ERROR } from "../device.ts";
import type { StoredFile } from "./port.ts";
import { createSha256 } from "./sha-256.ts";

/** How much of a file is in memory at a time: 4 MB. */
export const PIECE_BYTES = 4 * 1024 * 1024;

/** The place on the device where the files lie. Every call rejects with the device's own error when it is refused. */
export interface FileFolder {
  /** Begins an empty file apart from the whole ones, where nobody finds it before it is whole. */
  readonly begin: () => Promise<UnfinishedFile>;
}

/** A file that is being written. */
export interface UnfinishedFile {
  /**
   * Writes a piece behind the last one and returns how many of its bytes were taken. A full disk may show in nothing but a
   * smaller number.
   */
  readonly append: (piece: Bytes) => number;
  /**
   * Waits until the device has written everything down, and puts the file among the whole ones: whenever the app ends, it
   * is there whole or not at all. When these bytes are there already, nothing moves and the answer is `false`: somebody may
   * be reading them at this moment.
   *
   * Looking and moving are one step that no other copy can interrupt, not even one of a second window. Otherwise two copies
   * of the same bytes would both see a free place and both go there.
   */
  readonly moveUnlessThere: (fingerprint: string) => Promise<boolean>;
  /** Removes what was written. */
  readonly remove: () => Promise<void>;
}

/** Copies a file into the folder. `StoredFilesPort.keep` says what it promises. */
export function keepFile(folder: FileFolder, source: BookFile): Promise<Result<StoredFile>> {
  return attemptAll(async () => {
    refuseUnlessCount(source.size);
    const file = await folder.begin();
    const kept = await attemptAll(async () => {
      const copied = await copyPieces(source, file);
      if (!copied.ok) return copied;
      const isMoved = await file.moveUnlessThere(copied.value.fingerprint);
      if (!isMoved) await removeIfPossible(file);
      return copied;
    });
    if (!kept.ok) await removeIfPossible(file);
    return kept;
  });
}

/** Where nothing is written: it takes every piece and has nothing to put in its place. */
const NOWHERE: FileFolder = {
  begin: () =>
    Promise.resolve({
      append: ({ length }) => length,
      moveUnlessThere: () => Promise.resolve(true),
      remove: () => Promise.resolve(),
    }),
};

/** Reads a file to its end and answers as if it had been kept, without a copy. */
export const measureFile = (source: BookFile): Promise<Result<StoredFile>> =>
  keepFile(NOWHERE, source);

/** Runs work that has failures of its own. A refusal of the device becomes one more. */
export async function attemptAll<Value>(
  work: () => Promise<Result<Value>>,
): Promise<Result<Value>> {
  const outcome = await attempt(work);
  return outcome.ok ? outcome.value : outcome;
}

async function copyPieces(source: BookFile, file: UnfinishedFile): Promise<Result<StoredFile>> {
  const hash = createSha256();
  for (let from = 0; from < source.size; from += PIECE_BYTES) {
    const to = Math.min(from + PIECE_BYTES, source.size);
    const piece = await source.read(from, to);
    if (!piece.ok) return piece;
    refuseUnlessWhole(piece.value, to - from);
    hash.add(piece.value);
    const taken = file.append(piece.value);
    if (taken !== piece.value.length) {
      const message = `The device took ${String(taken)} of ${String(piece.value.length)} bytes. Free some space on it.`;
      throw new DOMException(message, FULL_DISK_ERROR);
    }
  }
  return { ok: true, value: { fingerprint: hash.end(), bytes: source.size } };
}

/** With `NaN` or a number below 0 no piece would be asked for, and an empty file would pass for the whole. */
function refuseUnlessCount(size: number): void {
  if (Number.isSafeInteger(size) && size >= 0) return;
  throw new Error(
    `The file to keep says that its size is ${String(size)}, which is no number of bytes. Correct its \`size\`.`,
  );
}

/** A source that gives fewer or more bytes than its size gives another file than it promised. */
function refuseUnlessWhole(piece: Bytes, expected: number): void {
  if (piece.length === expected) return;
  throw new Error(
    `The file to keep gave ${String(piece.length)} bytes where ${String(expected)} were asked for. ` +
      "Correct its `size` or its `read`.",
  );
}

/** What cannot be removed now is only space: `removeUnfinished` tries again, and the outcome of the copy counts more. */
async function removeIfPossible(file: UnfinishedFile): Promise<void> {
  await attempt(() => file.remove());
}
