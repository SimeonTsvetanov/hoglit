// The part of a CHM that is packed. All its files were laid one behind another and packed as one. But now and then the packing begins
// anew, and a table says where: so a page out of the middle needs only the run in which it stands.
import { type BookFile, type Bytes, charactersOf, type Result } from "@app/core/contracts";
import { failDamaged, failTooLarge, joinBytes, u32 } from "@app/engines/books";
import { CHM_LIMITS } from "./limits.ts";
import { FRAME, unpackLzx } from "./lzx/unpack-lzx.ts";
import { type Directory, u64 } from "./read-directory.ts";

/** Reads bytes out of the packed part, counted as they are unpacked. */
export type ReadPacked = (from: number, length: number) => Promise<Result<Bytes>>;

const STORE = "::DataSpace/Storage/MSCompressed/";
const TABLE = /^::DataSpace\/Storage\/MSCompressed\/Transform\/[^/]+\/InstanceData\/ResetTable$/;

/** What the files of the format say about the packing. */
interface Packing {
  /** Where the packed bytes are in the file. */
  readonly at: number;
  readonly packedLength: number;
  readonly length: number;
  /** Where each frame begins, counted from there. */
  readonly frames: readonly number[];
  /** How many bytes a run has, unpacked. */
  readonly run: number;
  readonly windowBits: number;
}

/** Opens the packed part. */
export async function openPackedPart(
  file: BookFile,
  directory: Directory,
): Promise<Result<ReadPacked>> {
  const packing = await readPacking(file, directory);
  if (!packing.ok) return packing;
  return { ok: true, value: createRunReader(file, packing.value) };
}

async function readPacking(
  file: BookFile,
  { entries, filesAt }: Directory,
): Promise<Result<Packing>> {
  const tableName = [...entries.keys()].find((name) => TABLE.test(name)) ?? "";
  const [control, table, content] = [`${STORE}ControlData`, tableName, `${STORE}Content`].map(
    (name) => entries.get(name),
  );
  if (!control || !table || !content) return failDamaged("It does not say how it is packed.");
  if (table.length > CHM_LIMITS.listBytes) {
    return failTooLarge("The table of its runs is too long.");
  }
  const readEntry = (entry: typeof control) =>
    file.read(filesAt + entry.from, Math.min(filesAt + entry.from + entry.length, file.size));
  const said = await readEntry(control);
  if (!said.ok) return said;
  const list = await readEntry(table);
  if (!list.ok) return list;
  const how = readControl(said.value);
  if (how === undefined) return failDamaged("It is packed in a way that is not known.");
  const frames = readFrames(list.value);
  const length = u64(list.value, 0x10);
  const isWhole = u64(list.value, 0x20) === FRAME && frames.length * FRAME >= length;
  if (!isWhole || length > CHM_LIMITS.unpackedBytes) {
    return failDamaged("The table of its runs is broken.");
  }
  const at = filesAt + content.from;
  return { ok: true, value: { ...how, at, packedLength: content.length, length, frames } };
}

function readControl(said: Bytes): Pick<Packing, "run" | "windowBits"> | undefined {
  // The second version counts in frames, and the first one in bytes.
  const unit = u32(said, 8) === 2 ? FRAME : 1;
  const run = u32(said, 12) * unit;
  const windowBits = Math.log2(u32(said, 16) * unit);
  const isKnown =
    charactersOf(said.subarray(4, 8)) === "LZXC" &&
    run > 0 &&
    run % FRAME === 0 &&
    run <= CHM_LIMITS.unpackedBytesOfOne &&
    Number.isInteger(windowBits);
  return isKnown ? { run, windowBits } : undefined;
}

function readFrames(table: Bytes): readonly number[] {
  const [count, begin] = [u32(table, 4), u32(table, 12)];
  const most = Math.max(0, Math.floor((table.length - begin) / 8));
  return Array.from({ length: Math.min(count, most) }, (_, index) => u64(table, begin + index * 8));
}

/** Keeps the last run: the next page mostly stands in it too. */
function createRunReader(file: BookFile, packing: Packing): ReadPacked {
  const { at, packedLength, length, frames, run, windowBits } = packing;
  let held: { readonly number: number; readonly bytes: Bytes } | undefined;
  const readRun = async (number: number): Promise<Result<Bytes>> => {
    if (held?.number === number) return { ok: true, value: held.bytes };
    const from = frames[(number * run) / FRAME] ?? 0;
    const to = frames[((number + 1) * run) / FRAME] ?? packedLength;
    if (to < from || at + to > file.size) return failDamaged("A packed run is cut short.");
    const packed = await file.read(at + from, at + to);
    if (!packed.ok) return packed;
    const runLength = Math.min(run, length - number * run);
    const bytes = unpackLzx({ packed: packed.value, length: runLength, windowBits });
    if (bytes === undefined) return failDamaged("A packed run is broken.");
    held = { number, bytes };
    return { ok: true, value: bytes };
  };
  return async (from, count) => {
    if (from + count > length) return failDamaged("A file is longer than the packed part.");
    const parts: Bytes[] = [];
    for (let number = Math.floor(from / run); number * run < from + count; number += 1) {
      const bytes = await readRun(number);
      if (!bytes.ok) return bytes;
      const begin = number * run;
      parts.push(bytes.value.subarray(Math.max(0, from - begin), from + count - begin));
    }
    return { ok: true, value: joinBytes(parts) };
  };
}
