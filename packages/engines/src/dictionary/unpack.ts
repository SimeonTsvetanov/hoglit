// Unpacking with what every browser we support has. A dictionary comes from anywhere, so there is a limit to all of it.
import type { BookFile, Bytes, Failure } from "@app/core/contracts";

/** The most that one part of a dictionary may have, unpacked. The largest ones that are read on phones have about half of it. */
export const MOST_BYTES = 500_000_000;

/** So much of a file is read at once. */
const STEP = 4_000_000;

/** Carries the failure of a file through functions that answer with bytes. */
export class UnreadableFile extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super(`A file of the dictionary cannot be read: ${failure.code}.`);
    this.failure = failure;
  }
}

/** Reads a part of a file. Throws `UnreadableFile` when it cannot be reached. */
export async function readPart(file: BookFile, from: number, to: number): Promise<Bytes> {
  const read = await file.read(from, to);
  if (!read.ok) throw new UnreadableFile(read.error);
  return read.value;
}

/** Reads all of a file, a part at a time. */
export function streamOf(file: BookFile): ReadableStream<Bytes> {
  let at = 0;
  return new ReadableStream<Bytes>({
    pull: async (controller) => {
      if (at >= file.size) {
        controller.close();
        return;
      }
      const part = await readPart(file, at, Math.min(at + STEP, file.size));
      at += part.length;
      controller.enqueue(part);
      if (part.length === 0) controller.error(new Error("The file ends before its size."));
    },
  });
}

/**
 * Unpacks a stream into a `Blob`, which a browser can keep on the disk. Throws when more comes out than a dictionary may have.
 */
export async function unpackToBlob(
  packed: ReadableStream<Bytes>,
  format: "gzip" | "deflate-raw" | undefined,
): Promise<Blob> {
  const unpacked =
    format === undefined ? packed : packed.pipeThrough(new DecompressionStream(format));
  const parts: Blob[] = [];
  let bytes = 0;
  const reader = unpacked.getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    bytes += next.value.length;
    if (bytes > MOST_BYTES) {
      await reader.cancel();
      throw new Error(`Unpacked it has more than ${String(MOST_BYTES)} bytes.`);
    }
    parts.push(new Blob([next.value]));
  }
  return new Blob(parts);
}

/** What ends a stream of "deflate" that was cut at a full flush: one last, empty piece. */
const LAST_PIECE = new Uint8Array([1, 0, 0, 255, 255]);

/**
 * Unpacks one piece of a text that was packed in pieces, each of them for itself.
 *
 * @param most - The most that comes out of it.
 */
export async function unpackPiece(packed: Bytes, most: number): Promise<Bytes> {
  const stream = new Blob([packed, LAST_PIECE])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const text = new Uint8Array(most);
  let length = 0;
  const reader = stream.getReader();
  try {
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      const part = next.value.subarray(0, most - length);
      text.set(part, length);
      length += part.length;
    }
  } catch (cause) {
    // The last piece of the text ends the stream by itself, and ours behind it is then too much. All of it has come by then.
    if (length === 0) throw cause;
  }
  return text.subarray(0, length);
}
