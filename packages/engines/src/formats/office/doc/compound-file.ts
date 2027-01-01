// Opens a compound file, the box in which Word, Excel and PowerPoint kept their documents from 1997 to 2007. It is a small disk in a file:
// sectors of one size, a table that says for each sector which one follows, and a list of names. Small things share sectors of their own.
// After the description that Microsoft has published ([MS-CFB]).
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { failDamaged, u8, u16, u32 } from "@app/engines/books";
import { text16 } from "./numbers.ts";

/** The things in a compound file, by their names. */
export interface CompoundFile {
  /** How many bytes a thing has, or `undefined` when there is none of this name. */
  readonly sizeOf: (name: string) => number | undefined;
  /** Reads a part of a thing, or all of it. What stands behind its end is left out. */
  readonly read: (name: string, from?: number, to?: number) => Promise<Result<Bytes>>;
}

const HEADER = 512;
const ENTRY = 128;
/** The header has room for so many sectors of the table, and names the others in sectors of their own. */
const TABLE_IN_HEADER = 109;
/** From here on a number names no sector: the end of a chain, a free one, one of the table. */
const NO_SECTOR = 0xff_ff_ff_fa;

/** A thing in the list of names. */
interface Entry {
  readonly first: number;
  readonly size: number;
}

/** Opens a file of which the first bytes say that it is one. It reads the table and the names, and the things when they are asked for. */
export async function openCompound(file: BookFile): Promise<Result<CompoundFile>> {
  const header = await file.read(0, Math.min(HEADER, file.size));
  if (!header.ok) return header;
  const shift = u16(header.value, 30);
  if (header.value.length < HEADER || (shift !== 9 && shift !== 12)) {
    return failDamaged("Its header is cut short, or its sectors have no known size.");
  }
  const disk = new Disk(file, 2 ** shift);
  const table = await readTable(disk, header.value);
  if (!table.ok) return table;
  const names = await disk.readChain(chainFrom(table.value, u32(header.value, 48)));
  if (!names.ok) return names;
  const entries = readEntries(names.value);
  const small = await openSmall(disk, header.value, table.value, entries.get(ROOT));
  if (!small.ok) return small;
  const cutoff = u32(header.value, 56);
  return {
    ok: true,
    value: {
      sizeOf: (name) => entries.get(name)?.size,
      read: (name, from = 0, to = Number.MAX_SAFE_INTEGER) => {
        const entry = entries.get(name);
        if (entry === undefined) return Promise.resolve(failDamaged(`It has no "${name}".`));
        const part = { from, to: Math.min(to, entry.size) };
        if (entry.size < cutoff) return Promise.resolve(small.value(entry, part));
        return disk.readChain(chainFrom(table.value, entry.first), part);
      },
    },
  };
}

/** From where to where, in bytes. */
interface Part {
  readonly from: number;
  readonly to: number;
}

/** The file as sectors of one size. The first one stands behind the header, which takes a sector as well. */
class Disk {
  readonly #file: BookFile;
  readonly sector: number;

  constructor(file: BookFile, sector: number) {
    this.#file = file;
    this.sector = sector;
  }

  get sectorCount(): number {
    return Math.ceil(this.#file.size / this.sector);
  }

  /** Reads a part of what lies in these sectors, one after another. Neighbours are read at once. */
  async readChain(
    chain: readonly number[],
    { from, to }: Part = { from: 0, to: chain.length * this.sector },
  ): Promise<Result<Bytes>> {
    const end = Math.min(to, chain.length * this.sector);
    const bytes = new Uint8Array(Math.max(0, end - from));
    let at = from;
    while (at < end) {
      const first = Math.floor(at / this.sector);
      let last = first;
      while ((last + 1) * this.sector < end && chain[last + 1] === (chain[last] ?? 0) + 1) {
        last += 1;
      }
      const until = Math.min(end, (last + 1) * this.sector);
      const place = ((chain[first] ?? 0) + 1) * this.sector + (at % this.sector);
      const read = await this.#readInside(place, place + until - at);
      if (!read.ok) return read;
      bytes.set(read.value, at - from);
      at = until;
    }
    return { ok: true, value: bytes };
  }

  /** The last sector of a file may be cut short, and its rest is 0 then. */
  async #readInside(from: number, to: number): Promise<Result<Bytes>> {
    if (from >= this.#file.size) return failDamaged("A sector lies behind its end.");
    return this.#file.read(from, Math.min(to, this.#file.size));
  }
}

/** Reads which sector follows each. */
async function readTable(disk: Disk, header: Bytes): Promise<Result<readonly number[]>> {
  const sectors = numbersIn(header.subarray(76, 76 + TABLE_IN_HEADER * 4));
  let next = u32(header, 68);
  for (let left = disk.sectorCount; next < NO_SECTOR && left > 0; left -= 1) {
    const more = await disk.readChain([next]);
    if (!more.ok) return more;
    const numbers = numbersIn(more.value);
    sectors.push(...numbers.slice(0, -1));
    next = numbers.at(-1) ?? NO_SECTOR;
  }
  const named = sectors.filter((sector) => sector < NO_SECTOR).slice(0, disk.sectorCount);
  const table = await disk.readChain(named);
  return table.ok ? { ok: true, value: numbersIn(table.value) } : table;
}

function numbersIn(bytes: Bytes): number[] {
  return Array.from({ length: Math.floor(bytes.length / 4) }, (_, at) => u32(bytes, at * 4));
}

/** Follows a chain to its end. One that runs in a circle ends after as many sectors as there are. */
function chainFrom(table: readonly number[], first: number): readonly number[] {
  const chain: number[] = [];
  for (
    let at = first;
    at < table.length && chain.length < table.length;
    at = table[at] ?? NO_SECTOR
  ) {
    chain.push(at);
  }
  return chain;
}

/** The first entry has the sectors of all small things. */
const ROOT = "";

/** Only the names count here: Word lays what matters to us next to each other. The first thing of a name wins. */
function readEntries(bytes: Bytes): ReadonlyMap<string, Entry> {
  const entries = new Map<string, Entry>();
  for (let at = 0; at + ENTRY <= bytes.length; at += ENTRY) {
    const isRoot = at === 0;
    const isThing = u8(bytes, at + 66) === 2;
    if (!isRoot && !isThing) continue;
    const name = isRoot ? ROOT : text16(bytes, at, Math.max(0, u16(bytes, at + 64) / 2 - 1));
    if (!entries.has(name)) {
      entries.set(name, { first: u32(bytes, at + 116), size: u32(bytes, at + 120) });
    }
  }
  return entries;
}

/** Reads the sectors that the small things share, and returns what takes one of them out. */
async function openSmall(
  disk: Disk,
  header: Bytes,
  table: readonly number[],
  root: Entry | undefined,
): Promise<Result<(entry: Entry, part: Part) => Result<Bytes>>> {
  const ways = await disk.readChain(chainFrom(table, u32(header, 60)));
  if (!ways.ok) return ways;
  const shared = await disk.readChain(chainFrom(table, root?.first ?? NO_SECTOR));
  if (!shared.ok) return shared;
  const smallTable = numbersIn(ways.value);
  const size = 2 ** Math.min(u16(header, 32), 9);
  const take = (entry: Entry, { from, to }: Part): Result<Bytes> => {
    const bytes = new Uint8Array(entry.size);
    chainFrom(smallTable, entry.first).forEach((sector, at) => {
      const left = entry.size - at * size;
      if (left <= 0) return;
      const start = sector * size;
      bytes.set(shared.value.subarray(start, start + Math.min(size, left)), at * size);
    });
    return { ok: true, value: bytes.slice(from, to) };
  };
  return { ok: true, value: take };
}
