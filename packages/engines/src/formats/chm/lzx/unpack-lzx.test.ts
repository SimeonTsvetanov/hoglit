import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { makeNoise } from "@app/engines/books/kit";
import { packLzx } from "@app/samples";
import { FRAME, unpackLzx } from "./unpack-lzx.ts";

const windowBits = 16;
const unpack = (packed: Uint8Array<ArrayBuffer>, length: number) =>
  unpackLzx({ packed, length, windowBits });

const WORDS = "the sea was calm and the boat was far from the shore ".repeat(3000);
/** Words, then noise, then one letter: each of the three kinds of blocks gets each of them. */
const MIXED = Uint8Array.from([
  ...new TextEncoder().encode(WORDS).subarray(0, FRAME * 2),
  ...makeNoise(FRAME * 2),
  ...new Uint8Array(FRAME * 2 + 1).fill(0x61),
]);

describe("LZX", () => {
  it.each([1, 2, 300, FRAME - 1, FRAME, FRAME + 1, FRAME * 3 + 5, MIXED.length])(
    "gives back %d bytes",
    (length) => {
      const bytes = MIXED.slice(0, length);
      expect(unpack(packLzx(bytes).bytes, length)).toEqual(bytes);
    },
  );

  it("gives back whatever was packed", async () => {
    const letters = fc.array(fc.constantFrom(0, 97, 98, 99, 255), { maxLength: 3000 });
    await fc.assert(
      fc.property(letters, (numbers) => {
        const bytes = Uint8Array.from(numbers);
        expect(unpack(packLzx(bytes).bytes, bytes.length)).toEqual(bytes);
      }),
      { numRuns: 60 },
    );
  });

  it("says that a run is broken, and never throws", async () => {
    const { bytes } = packLzx(MIXED.slice(0, FRAME * 3));
    expect(unpack(bytes.slice(0, 1000), FRAME * 3)).toBeUndefined();
    await fc.assert(
      fc.property(fc.uint8Array({ maxLength: 400 }), (noise) => {
        const unpacked = unpack(Uint8Array.from(noise), 5000);
        expect(unpacked === undefined || unpacked.length === 5000).toBe(true);
      }),
    );
  });

  it("knows no window that the format does not have", () => {
    expect(unpackLzx({ packed: new Uint8Array(20), length: 4, windowBits: 14 })).toBeUndefined();
  });
});
