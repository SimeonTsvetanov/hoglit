// The texts of a dictionary, out of which any part can be read without unpacking the rest. Dictionaries have a form of gzip for
// that, "dictzip": the text is packed in pieces of one size, and the head of the file says how long each packed piece is.
// Described in the manual page dictzip(1) of dictd.
import type { BookFile, Bytes } from "@app/core/contracts";
import { readPart, unpackPiece } from "./unpack.ts";

/** Texts of which any part can be read. */
export interface Texts {
  readonly read: (from: number, bytes: number) => Promise<Bytes>;
}

/** Where the packed pieces lie. */
interface Pieces {
  /** How much of the text is in each, but the last one. */
  readonly length: number;
  /** Where each begins in the file, and where the last one ends. */
  readonly begins: readonly number[];
}

/** The flags of the head of a gzip that say what else stands in it. */
const [HAS_CHECK, HAS_EXTRA, HAS_NAME, HAS_COMMENT] = [2, 4, 8, 16];

/** Extra fields, a name and a comment: a head is never longer. */
const LONGEST_HEAD = 200_000;

/** Reads the head of a file. Returns nothing when it is not packed in pieces. */
export async function findPieces(file: BookFile): Promise<Pieces | undefined> {
  const head = await readPart(file, 0, Math.min(LONGEST_HEAD, file.size));
  const view = new DataView(head.buffer, head.byteOffset, head.length);
  if (head.length < 12 || view.getUint16(0) !== 0x1f_8b) return undefined;
  const flags = view.getUint8(3);
  if ((flags & HAS_EXTRA) === 0) return undefined;
  const extraEnd = 12 + view.getUint16(10, true);
  const field = findField(view, extraEnd);
  if (field === undefined) return undefined;

  let at = extraEnd;
  for (const flag of [HAS_NAME, HAS_COMMENT]) {
    if ((flags & flag) !== 0) at = head.indexOf(0, at) + 1;
  }
  if ((flags & HAS_CHECK) !== 0) at += 2;
  const [length, count] = [view.getUint16(field + 2, true), view.getUint16(field + 4, true)];
  const begins = [at];
  for (let piece = 0; piece < count; piece += 1) {
    at += view.getUint16(field + 6 + piece * 2, true);
    begins.push(at);
  }
  return length === 0 ? undefined : { length, begins };
}

/** Finds the field "RA" (random access), and returns where its content begins. */
function findField(view: DataView, end: number): number | undefined {
  let at = 12;
  while (at + 4 <= Math.min(end, view.byteLength)) {
    const [name, length] = [view.getUint16(at), view.getUint16(at + 2, true)];
    if (name === 0x52_41) return at + 4 + length <= view.byteLength ? at + 4 : undefined;
    at += 4 + length;
  }
  return undefined;
}

/** Reads out of a file that is packed in pieces. The piece that was read last is kept: several meanings lie beside each other. */
export function readPacked(file: BookFile, { length, begins }: Pieces): Texts {
  let last: { readonly piece: number; readonly text: Promise<Bytes> } | undefined;
  const open = async (piece: number): Promise<Bytes> => {
    const [from, to] = [begins[piece], begins[piece + 1]];
    if (from === undefined || to === undefined) throw new Error("The text ends before this place.");
    return unpackPiece(await readPart(file, from, to), length);
  };
  const textOf = (piece: number): Promise<Bytes> => {
    if (last?.piece !== piece) last = { piece, text: open(piece) };
    return last.text;
  };
  return {
    read: async (from, bytes) => {
      const found = new Uint8Array(bytes);
      let done = 0;
      while (done < bytes) {
        const at = from + done;
        const text = await textOf(Math.floor(at / length));
        const part = text.subarray(at % length, (at % length) + bytes - done);
        if (part.length === 0) throw new Error("The text ends before this place.");
        found.set(part, done);
        done += part.length;
      }
      return found;
    },
  };
}

/** Reads out of a file that is not packed. */
export function readPlain(file: BookFile): Texts {
  return { read: (from, bytes) => readPart(file, from, from + bytes) };
}
