// A new file that is made of pieces: what is written anew, and stretches of the old file, which stay where they are. So a recording of
// a gigabyte is cut without ever being in the memory.
import type { BookFile, Bytes, Failure, Result } from "@app/core/contracts";

/** A stretch of the old file. */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}

/** Bytes that are new, or a stretch of the old file. */
export type Piece = Bytes | Stretch;

/** Ends the work from any depth when the old file cannot be read. `makeSound` makes an answer of it. */
export class UnreadableSound extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super("The recording cannot be read.");
    this.failure = failure;
  }
}

/** Reads a part of a file, or throws {@link UnreadableSound}. */
export async function readPart(file: BookFile, from: number, to: number): Promise<Bytes> {
  const read = await file.read(from, Math.min(to, file.size));
  if (!read.ok) throw new UnreadableSound(read.error);
  return read.value;
}

/** Returns how many bytes a piece has. */
export const sizeOf = (piece: Piece): number =>
  piece instanceof Uint8Array ? piece.length : piece.to - piece.from;

/** Returns how many bytes several pieces have. */
export const sizeOfAll = (pieces: readonly Piece[]): number =>
  pieces.reduce((sum, piece) => sum + sizeOf(piece), 0);

/** Two stretches that lie this near to each other are read at once: one reading costs more than a few bytes for nothing. */
const NEAR = 65_536;

/** A piece, or a part of one, and where it goes in the answer. */
interface Wanted {
  readonly piece: Piece;
  readonly at: number;
}

/** Makes one file of pieces. It reads from the old one when it is read. */
export function fileOfPieces(source: BookFile, pieces: readonly Piece[]): BookFile {
  const starts = new Float64Array(pieces.length);
  let size = 0;
  for (const [index, piece] of pieces.entries()) {
    starts[index] = size;
    size += sizeOf(piece);
  }
  return {
    size,
    read: async (from, to) => {
      const end = Math.min(to, size);
      const all = new Uint8Array(Math.max(0, end - from));
      const failure = await fill(all, source, wantedBetween({ pieces, starts }, from, end));
      return failure ?? { ok: true, value: all };
    },
  };
}

interface Placed {
  readonly pieces: readonly Piece[];
  /** Where each of them begins in the new file. */
  readonly starts: Float64Array;
}

/** Returns the parts of the pieces that lie between two places of the new file. */
function wantedBetween({ pieces, starts }: Placed, from: number, to: number): readonly Wanted[] {
  const wanted: Wanted[] = [];
  for (let index = pieceAt(starts, from); index < pieces.length; index += 1) {
    const [piece, start] = [pieces[index], starts[index] ?? 0];
    if (piece === undefined || start >= to) break;
    const first = Math.max(0, from - start);
    const last = Math.min(sizeOf(piece), to - start);
    if (first >= last) continue;
    wanted.push({ piece: cut(piece, first, last), at: start + first - from });
  }
  return wanted;
}

const cut = (piece: Piece, from: number, to: number): Piece =>
  piece instanceof Uint8Array
    ? piece.subarray(from, to)
    : { from: piece.from + from, to: piece.from + to };

/** Returns the last piece that begins at a place or before it. */
function pieceAt(starts: Float64Array, place: number): number {
  let [low, high] = [0, starts.length - 1];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((starts[middle] ?? 0) <= place) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Puts everything in its place. The answer is a failure, or nothing. */
async function fill(
  all: Bytes,
  source: BookFile,
  wanted: readonly Wanted[],
): Promise<Extract<Result<never>, { readonly ok: false }> | undefined> {
  const old: Copied[] = [];
  for (const { piece, at } of wanted) {
    if (piece instanceof Uint8Array) all.set(piece, at);
    else old.push({ ...piece, at });
  }
  for (const group of groupNear(old)) {
    const [base, end] = [group[0]?.from ?? 0, group.at(-1)?.to ?? 0];
    const read = await source.read(base, end);
    if (!read.ok) return read;
    if (read.value.length < end - base) return SHORTER;
    for (const { from, to, at } of group) all.set(read.value.subarray(from - base, to - base), at);
  }
  return undefined;
}

/** A stretch of the old file, and where it goes. */
interface Copied extends Stretch {
  readonly at: number;
}

const SHORTER = {
  ok: false,
  error: { code: "FILE_NOT_READ", cause: "The recording is shorter than it was." },
} as const;

/** Groups what is read at once. */
function groupNear(stretches: readonly Copied[]): readonly (readonly Copied[])[] {
  const groups: Copied[][] = [];
  for (const stretch of stretches) {
    const group = groups.at(-1);
    const before = group?.at(-1)?.to ?? Infinity;
    if (group && stretch.from >= before && stretch.from - before < NEAR) group.push(stretch);
    else groups.push([stretch]);
  }
  return groups;
}
