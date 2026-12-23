import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readZip } from "./test/read-zip.ts";
import { deflateFile, storeFile, writeZip } from "./zip.ts";

const NOTE = Buffer.from("A line. A line. A line.");

describe("writeZip", () => {
  it("gives back every file as it was, whatever its name and its bytes", async () => {
    const files = fc.uniqueArray(
      fc.record({
        // A name that is no proper Unicode would be changed on its way into UTF-8.
        path: fc.string({ unit: "grapheme", minLength: 1 }),
        bytes: fc.uint8Array({ maxLength: 300 }),
        isStored: fc.boolean(),
      }),
      { selector: ({ path }) => path },
    );
    // When it fails, fast-check prints a seed and a path: give both to fc.assert to see the same case again.
    await fc.assert(
      fc.property(files, (given) => {
        const archive = writeZip(
          given.map(({ path, bytes, isStored }) =>
            isStored ? storeFile(path, bytes) : deflateFile(path, bytes),
          ),
        );
        expect(
          readZip(archive).map(({ path, bytes, isStored }) => ({
            path,
            bytes: new Uint8Array(bytes),
            isStored,
          })),
        ).toEqual(given);
      }),
    );
  });

  it("writes the bytes that are written down here, on every computer", () => {
    const archive = writeZip([storeFile("a", Buffer.from("b"))]);

    expect(Buffer.from(archive).toString("hex")).toBe(
      "504b0304" + // a file: version 2.0, names in UTF-8, stored, 1 January 1980, midnight
        "1400" +
        "0008" +
        "0000" +
        "0000" +
        "2100" +
        "f9efbe71" +
        "01000000" +
        "01000000" +
        "0100" +
        "0000" +
        "61" +
        "62" +
        "504b0102" + // the directory says the same, and that the file begins at 0
        "1400" +
        "1400" +
        "0008" +
        "0000" +
        "0000" +
        "2100" +
        "f9efbe71" +
        "01000000" +
        "01000000" +
        "0100" +
        "0000" +
        "0000" +
        "0000" +
        "0000" +
        "00000000" +
        "00000000" +
        "61" +
        "504b0506" + // the end: one file, 47 bytes of directory from byte 32 on
        "0000" +
        "0000" +
        "0100" +
        "0100" +
        "2f000000" +
        "20000000" +
        "0000",
    );
  });

  it("makes a file smaller when it is asked to", () => {
    const { packed, method } = deflateFile("note.txt", Buffer.alloc(1000, NOTE));

    expect(method).toBe("deflated");
    expect(packed.length).toBeLessThan(600);
  });

  it("refuses more files than the plain format can count", () => {
    const files = Array.from({ length: 65_535 }, () => storeFile("a", NOTE));

    expect(() => writeZip(files)).toThrow(
      new RangeError("A plain ZIP holds 65534 files, not 65535. Ask for fewer."),
    );
  });

  it("refuses a file whose size the plain format cannot write", () => {
    const file = { ...storeFile("a.txt", NOTE), unpackedSize: 2 ** 32 - 1 };

    expect(() => writeZip([file])).toThrow(
      new RangeError("A plain ZIP holds files below 4 GB. Make a.txt smaller."),
    );
  });
});
