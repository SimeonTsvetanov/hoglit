// The file as a list of records, which is what every MOBI is: a small database of the Palm, with the details of the book in the first
// record, its text in the next ones, and its pictures behind them.
import type { BookFile, Bytes, Result } from "@app/core/contracts";
import { failDamaged, failTooLarge } from "@app/engines/books";
import { MOBI_LIMITS } from "./limits.ts";
import { numberAt } from "./numbers.ts";

/** The records of a file, or of the second book in it. */
export interface Records {
  readonly count: number;
  /** Reads one record. The number of one that is not there is a damage of the file. */
  readonly read: (index: number) => Promise<Result<Bytes>>;
  /** Reads neighbours at once, from the first to before the last. */
  readonly readAll: (from: number, to: number) => Promise<Result<readonly Bytes[]>>;
  /** Returns the same records, counted from another one. */
  readonly startingAt: (first: number) => Records;
}

const HEADER = 78;
/** What the list says of a record: where it begins, and a number that nobody needs. */
const LINE = 8;

/** Reads the list of the records, and none of them. */
export async function openRecords(file: BookFile): Promise<Result<Records>> {
  const header = await file.read(0, HEADER);
  if (!header.ok) return header;
  const count = header.value.length < HEADER ? 0 : numberAt(header.value, 76, 2);
  const list = await file.read(HEADER, HEADER + count * LINE);
  if (!list.ok) return list;
  const begins = Array.from({ length: count }, (_, index) => numberAt(list.value, index * LINE));
  const isInOrder = begins.every((begin, index) => begin <= (begins[index + 1] ?? file.size));
  if (count === 0 || !isInOrder) return failDamaged("The list of its records is broken.");
  return { ok: true, value: listRecords(file, [...begins, file.size], 0) };
}

function listRecords(file: BookFile, begins: readonly number[], first: number): Records {
  const readAll: Records["readAll"] = async (from, to) => {
    const places = begins.slice(first + from, first + to + 1);
    const [begin] = places;
    const end = places.at(-1);
    if (from < 0 || begin === undefined || end === undefined || places.length !== to - from + 1) {
      return failDamaged(`It has no records ${String(from)} to ${String(to)}.`);
    }
    if (end - begin > MOBI_LIMITS.recordBytes) return failTooLarge("A record is too large.");
    const bytes = await file.read(begin, end);
    if (!bytes.ok) return bytes;
    if (bytes.value.length < end - begin) return failDamaged("The file ends inside a record.");
    const records = places
      .slice(0, -1)
      .map((place, index) => bytes.value.subarray(place - begin, (places[index + 1] ?? 0) - begin));
    return { ok: true, value: records };
  };
  return {
    count: begins.length - 1 - first,
    readAll,
    read: async (index) => {
      const read = await readAll(index, index + 1);
      return read.ok ? { ok: true, value: read.value[0] ?? new Uint8Array() } : read;
    },
    startingAt: (next) => listRecords(file, begins, first + next),
  };
}
