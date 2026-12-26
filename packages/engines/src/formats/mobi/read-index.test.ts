import { expect, it } from "vitest";
import type { Bytes } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { readIndex } from "./read-index.ts";
import type { Records } from "./records.ts";

/** Returns records from their bytes. */
function recordsOf(all: readonly Bytes[]): Records {
  return {
    count: all.length,
    read: (index) => Promise.resolve({ ok: true, value: all[index] ?? new Uint8Array() }),
    readAll: (from, to) => Promise.resolve({ ok: true, value: all.slice(from, to) }),
    startingAt: (first) => recordsOf(all.slice(first)),
  };
}

const HEADER = 56;
/** Makes the head of a list: its mark, and numbers of two bytes at their places. */
function headOf(fields: Readonly<Record<number, number>>, rest: readonly number[]): Bytes {
  const record = new Uint8Array(HEADER + rest.length);
  record.set(new TextEncoder().encode("INDX"));
  for (const [at, value] of Object.entries(fields)) {
    record.set([value >> 8, value & 0xff], Number(at) + 2);
  }
  record.set(rest, HEADER);
  return record;
}

it("reads values that are there several times, whether counted in bits, in values or in bytes", async () => {
  // Tag 1 has two bits of the first byte, tag 2 with two numbers each has the next two, tag 3 one bit of the second byte.
  const table = [0x54, 0x41, 0x47, 0x58, 0, 0, 0, 32, 0, 0, 0, 2];
  const tags = [1, 1, 0b0011, 0, 2, 2, 0b1100, 0, 0, 0, 0, 1, 3, 1, 1, 0, 0, 0, 0, 1];
  const line = [1, 0x78, 0b1110, 1, 0x84, 0x81, 0x82, 0x83, 0x84, 0x85, 0x01, 0x80, 0x87];
  const records = recordsOf([
    headOf({ 4: HEADER, 24: 1 }, [...table, ...tags]),
    headOf({ 4: HEADER, 20: HEADER + line.length, 24: 1 }, [
      ...line,
      0x49,
      0x44,
      0x58,
      0x54,
      0,
      HEADER,
    ]),
  ]);
  const { lines } = valueOf(await readIndex(records, 0, "utf-8"), "the list");
  expect(lines).toHaveLength(1);
  const valuesOf = (tag: number): readonly (number | undefined)[] =>
    [0, 1, 2, 3, 4].map((place) => lines[0]?.valueOf(tag, place));
  expect(lines[0]?.name).toBe("x");
  expect(valuesOf(1)).toEqual([1, 2, undefined, undefined, undefined]);
  expect(valuesOf(2)).toEqual([3, 4, 5, 128, undefined]);
  expect(valuesOf(3)).toEqual([7, undefined, undefined, undefined, undefined]);
});

it("is damaged when no list is there", async () => {
  expect(await readIndex(recordsOf([new Uint8Array(100)]), 0, "utf-8")).toMatchObject({
    ok: false,
    error: { code: "READER_FILE_DAMAGED" },
  });
});
