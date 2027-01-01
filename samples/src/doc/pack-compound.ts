// Packs a compound file for a test: the box of old files of Office, with a table that says which sector follows each.
import { type Bytes, fillPlaces, joinAll, little, padTo, wide } from "../little-numbers.ts";

const [SECTOR, SMALL, CUTOFF, ENTRY] = [512, 64, 4096, 128];
const [END, FREE, TABLE] = [0xff_ff_ff_fe, 0xff_ff_ff_ff, 0xff_ff_ff_fd];

/** Packs things by their names. Those below 4096 bytes share sectors, as the format asks for. */
export function packCompound(things: Readonly<Record<string, Uint8Array>>): Bytes {
  const sectors: Bytes[] = [];
  const table: number[] = [];
  const smallTable: number[] = [];
  const shared: Bytes[] = [];
  /** Lays bytes into sectors one after another, and returns the first one. */
  const lay = (bytes: Uint8Array): number => {
    if (bytes.length === 0) return END;
    const first = sectors.length;
    const count = Math.ceil(bytes.length / SECTOR);
    const padded = padTo(bytes, SECTOR);
    for (let at = 0; at < count; at += 1) {
      sectors.push(padded.slice(at * SECTOR, (at + 1) * SECTOR));
      table.push(at === count - 1 ? END : first + at + 1);
    }
    return first;
  };
  const layShared = (bytes: Uint8Array): number => {
    if (bytes.length === 0) return END;
    const first = smallTable.length;
    const count = Math.ceil(bytes.length / SMALL);
    shared.push(padTo(bytes, SMALL));
    smallTable.push(
      ...Array.from({ length: count }, (_, at) => (at === count - 1 ? END : first + at + 1)),
    );
    return first;
  };
  const entries = Object.entries(things).map(([name, bytes]) =>
    writeEntry(name, 2, bytes.length < CUTOFF ? layShared(bytes) : lay(bytes), bytes.length),
  );
  const together = joinAll(...shared);
  const root = writeEntry("Root Entry", 5, lay(together), together.length);
  const names = lay(padTo(joinAll(root, ...entries), SECTOR));
  const ways = lay(numbers(smallTable, FREE));
  const tableSize = countTable(table.length);
  const tableAt = Array.from({ length: tableSize }, (_, at) => table.length + at);
  table.push(...tableAt.map(() => TABLE));
  const header = writeHeader({ names, ways, smallTable: smallTable.length, tableAt });
  return joinAll(header, ...sectors, numbers(table, FREE));
}

/** The table says of its own sectors, too, what they are. */
function countTable(sectors: number): number {
  let count = 1;
  while (count * (SECTOR / 4) < sectors + count) count += 1;
  return count;
}

const numbers = (list: readonly number[], rest: number): Bytes => {
  const size = Math.ceil(list.length / (SECTOR / 4)) * (SECTOR / 4);
  return joinAll(...Array.from({ length: size }, (_, at) => little(list[at] ?? rest)));
};

function writeEntry(name: string, kind: 2 | 5, first: number, size: number): Bytes {
  const entry = fillPlaces(ENTRY, { 68: FREE, 72: FREE, 76: FREE, 116: first, 120: size });
  entry.set(wide(name));
  entry.set(little((name.length + 1) * 2, 2), 64);
  entry.set([kind, 1], 66);
  return entry;
}

function writeHeader(said: {
  readonly names: number;
  readonly ways: number;
  readonly smallTable: number;
  readonly tableAt: readonly number[];
}): Bytes {
  const { names, ways, smallTable, tableAt } = said;
  const header = fillPlaces(SECTOR, {
    24: 0x0003_003e,
    28: 0x0009_fffe,
    32: 6,
    44: tableAt.length,
    48: names,
    56: CUTOFF,
    60: ways,
    64: Math.ceil(smallTable / (SECTOR / 4)),
    68: END,
  });
  header.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  for (let at = 0; at < 109; at += 1) header.set(little(tableAt[at] ?? FREE), 76 + at * 4);
  return header;
}
