// The lists of an MP4 that say where each packet lies and how long it sounds. They are kept as short as in the file: a long book has
// more than a million packets.
import type { Bytes } from "@app/core/contracts";
import { type Box, findBox, viewOf } from "./boxes.ts";

/** Packets one after another that sound equally long. */
export interface Run {
  readonly count: number;
  /** In units, of which the track says how many make a second. */
  readonly length: number;
}

/** Packets that lie one behind the other in the file. */
export interface Chunk {
  /** Its first packet. */
  readonly first: number;
  /** Where it begins, counted from the beginning of the MP4. */
  readonly at: number;
}

/** All packets of a track. */
export interface SampleTable {
  /** The bytes of each. */
  readonly sizes: Uint32Array;
  readonly chunks: readonly Chunk[];
  readonly runs: readonly Run[];
}

/** The version and the flags stand before the first number. */
const FIRST = 4;

/** Reads the lists. `undefined` when one is missing or they do not fit together. */
export function readSampleTable(bytes: Bytes, table: Box): SampleTable | undefined {
  const viewIn = (name: string): DataView | undefined => {
    const found = findBox(bytes, table, name);
    return found && viewOf(bytes.subarray(found.from, found.to));
  };
  const [lengths, groups, sizes] = [viewIn("stts"), viewIn("stsc"), viewIn("stsz")];
  const near = viewIn("stco");
  const places = near ?? viewIn("co64");
  if (!lengths || !groups || !sizes || !places) return undefined;
  try {
    const all = readSizes(sizes);
    const chunks = placeChunks(groups, readPlaces(places, near === undefined), all.length);
    const runs = readRuns(lengths);
    const timed = runs.reduce((sum, { count }) => sum + count, 0);
    if (all.length === 0 || chunks === undefined || timed < all.length) return undefined;
    return { sizes: all, chunks, runs };
  } catch (cause) {
    if (cause instanceof RangeError) return undefined; // a list is shorter than it says
    throw cause;
  }
}

/** All lists are of this form: how many entries, and then each with a few numbers. */
function readRuns(view: DataView): readonly Run[] {
  return Array.from({ length: countIn(view, FIRST, 8) }, (_, at) => ({
    count: view.getUint32(8 + at * 8),
    length: view.getUint32(12 + at * 8),
  }));
}

/** Reads a number of entries, and refuses one for which there is no room. */
function countIn(view: DataView, at: number, entryBytes: number): number {
  const count = view.getUint32(at);
  if (at + 4 + count * entryBytes > view.byteLength) throw new RangeError("A list is cut off.");
  return count;
}

function readSizes(view: DataView): Uint32Array {
  const same = view.getUint32(FIRST);
  if (same !== 0) return new Uint32Array(view.getUint32(8)).fill(same);
  return Uint32Array.from({ length: countIn(view, 8, 4) }, (_, at) => view.getUint32(12 + at * 4));
}

function readPlaces(view: DataView, isFar: boolean): readonly number[] {
  const entryBytes = isFar ? 8 : 4;
  return Array.from({ length: countIn(view, FIRST, entryBytes) }, (_, at) => {
    const place = 8 + at * entryBytes;
    return isFar ? Number(view.getBigUint64(place)) : view.getUint32(place);
  });
}

/** Says of each chunk which packet is its first. The file says only from which chunk on each has how many. */
function placeChunks(
  groups: DataView,
  places: readonly number[],
  count: number,
): readonly Chunk[] | undefined {
  const entries = Array.from({ length: countIn(groups, FIRST, 12) }, (_, at) => ({
    from: groups.getUint32(8 + at * 12) - 1,
    packets: groups.getUint32(12 + at * 12),
  }));
  let [entry, first] = [0, 0];
  const chunks = places.map((at, index): Chunk => {
    if ((entries[entry + 1]?.from ?? Infinity) <= index) entry += 1;
    const chunk = { first, at };
    first += entries[entry]?.packets ?? 0;
    return chunk;
  });
  return first >= count ? chunks : undefined;
}

/** Returns how many units the packets from one to before another one sound. */
export function unitsBetween(runs: readonly Run[], from: number, to: number): number {
  return cutRuns(runs, from, to).reduce((sum, { count, length }) => sum + count * length, 0);
}

/** Returns the runs of only these packets. */
export function cutRuns(runs: readonly Run[], from: number, to: number): readonly Run[] {
  let first = 0;
  return runs.flatMap(({ count, length }) => {
    const [begin, end] = [Math.max(from, first), Math.min(to, first + count)];
    first += count;
    return begin < end ? [{ count: end - begin, length }] : [];
  });
}

/** Returns the packet whose beginning is next to a time in units. */
export function packetAtUnit(runs: readonly Run[], unit: number): number {
  let [first, before] = [0, 0];
  for (const { count, length } of runs) {
    if (unit < before + count * length) return first + Math.round((unit - before) / length);
    first += count;
    before += count * length;
  }
  return first;
}

/** Packets that lie together in the new file. */
export interface Group {
  readonly from: number;
  readonly to: number;
  readonly packets: number;
}

/** About a second and a half of sound: a player finds a place in the file by these groups. */
const MOST_IN_GROUP = 64;

/** Lists where the packets from one to before another one lie, in groups that can be copied as they are. */
export function groupPackets(
  { sizes, chunks }: SampleTable,
  from: number,
  to: number,
): readonly Group[] {
  const groups: { from: number; to: number; packets: number }[] = [];
  let chunk = Math.max(
    0,
    chunks.findLastIndex(({ first }) => first <= from),
  );
  let at = chunks[chunk]?.at ?? 0;
  for (let packet = chunks[chunk]?.first ?? 0; packet < to; packet += 1) {
    while (chunks[chunk + 1]?.first === packet) {
      chunk += 1;
      at = chunks[chunk]?.at ?? 0;
    }
    const size = sizes[packet] ?? 0;
    if (packet >= from) {
      const last = groups.at(-1);
      if (last?.to === at && last.packets < MOST_IN_GROUP) {
        last.to += size;
        last.packets += 1;
      } else groups.push({ from: at, to: at + size, packets: 1 });
    }
    at += size;
  }
  return groups;
}
