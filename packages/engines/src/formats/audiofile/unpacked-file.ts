// A packed file in a ZIP, unpacked while it is read. Packed bytes can only be read from the beginning, so whoever reads from
// front to back pays once, and whoever goes back pays anew.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { failDamaged, failWith, UnreadableFile } from "./failures.ts";

const PIECE = 256 * 1024;

/** A place in the unpacked bytes, from which it can only go forward. */
interface Unpacking {
  readonly source: ReadableStreamDefaultReader<Bytes>;
  /** Where the bytes in `rest` begin. */
  at: number;
  rest: Bytes;
}

/** Unpacks from the beginning. */
function begin(packed: BookFile): Unpacking {
  let from = 0;
  const pieces = new ReadableStream<Bytes>({
    pull: async (controller) => {
      if (from >= packed.size) {
        controller.close();
        return;
      }
      const read = await packed.read(from, from + PIECE);
      if (!read.ok) throw new UnreadableFile(read.error);
      from += PIECE;
      controller.enqueue(read.value);
    },
  });
  const source = pieces.pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  return { source, at: 0, rest: new Uint8Array() };
}

/** Takes the bytes from `from` to `to`, and leaves the place behind them. */
async function take(unpacking: Unpacking, from: number, to: number): Promise<Bytes> {
  const all = new Uint8Array(to - from);
  while (unpacking.at < to) {
    if (unpacking.rest.length === 0) {
      const { done, value } = await unpacking.source.read();
      if (done) throw new Error("It ends before the length that its list gives.");
      unpacking.rest = value;
      continue;
    }
    const goal = unpacking.at < from ? from : to;
    const piece = unpacking.rest.subarray(0, goal - unpacking.at);
    if (goal === to) all.set(piece, unpacking.at - from);
    unpacking.at += piece.length;
    unpacking.rest = unpacking.rest.subarray(piece.length);
  }
  return all;
}

/**
 * Makes a file of packed bytes ("deflate").
 *
 * @param packed - The packed bytes.
 * @param size - How many there are unpacked.
 */
export function unpackFile(packed: BookFile, size: number): BookFile {
  let unpacking: Unpacking | undefined;
  /** One read after the other: two would take the bytes from each other. */
  let last: Promise<unknown> = Promise.resolve();

  const read = async (from: number, to: number): Promise<Result<Bytes>> => {
    if (unpacking === undefined || unpacking.at > from) {
      await unpacking?.source.cancel().catch(() => undefined); // it may have broken off already
      unpacking = begin(packed);
    }
    try {
      return { ok: true, value: await take(unpacking, from, to) };
    } catch (cause) {
      unpacking = undefined;
      return cause instanceof UnreadableFile ? failWith(cause) : failDamaged(cause);
    }
  };
  return {
    size,
    read: (from, to) => {
      const answer = last.then(() => read(Math.min(from, size), Math.min(to, size)));
      last = answer;
      return answer;
    },
  };
}
