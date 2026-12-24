// Our SHA-256 against the published examples of NIST and against the one of the platform.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createSha256, paddingOf } from "./sha-256.ts";
import { madeUpBytes, sha256Of } from "./test/made-up-files.ts";

const bytesOf = (text: string) => new TextEncoder().encode(text);

describe("createSha256", () => {
  // "Descriptions of SHA-256" and "Additional examples" of NIST, and the example of a million letters from FIPS 180-2.
  it.each([
    ["nothing", "", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
    ["one block", "abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"],
    [
      "56 bytes, whose length needs a second block",
      "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq",
      "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    ],
    [
      "two blocks",
      "abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu",
      "cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1",
    ],
    [
      "a million letters",
      "a".repeat(1_000_000),
      "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0",
    ],
  ])("gives the published hash of %s", (_what, text, expected) => {
    const hash = createSha256();
    hash.add(bytesOf(text));
    expect(hash.end()).toBe(expected);
  });

  // Up to two blocks and beyond, so that every length of the padding comes twice: at 55 and 119 it needs no zeros at all.
  it("gives the hash of the platform for every length, at once and byte by byte", async () => {
    for (let length = 0; length <= 130; length += 1) {
      const bytes = madeUpBytes(length);
      const atOnce = createSha256();
      atOnce.add(bytes);
      const byteByByte = createSha256();
      for (const byte of bytes) byteByByte.add(new Uint8Array([byte]));
      const expected = await sha256Of(bytes);
      expect([atOnce.end(), byteByByte.end()], `${String(length)} bytes`).toEqual([
        expected,
        expected,
      ]);
    }
  });

  it("gives the hash of the platform, however the bytes are cut", async () => {
    const pieces = fc.array(fc.uint8Array({ maxLength: 200 }), { maxLength: 8 });
    await fc.assert(
      fc.property(pieces, async (cut) => {
        const hash = createSha256();
        for (const piece of cut) hash.add(new Uint8Array(piece));
        const whole = new Uint8Array(cut.flatMap((piece) => [...piece]));
        expect(hash.end()).toBe(await sha256Of(whole));
      }),
    );
  });

  it("takes a window into larger memory for what it is, and forgets it at once", async () => {
    const memory = new Uint8Array(1000).fill(7);
    const hash = createSha256();
    hash.add(memory.subarray(100, 230));
    memory.fill(0);
    expect(hash.end()).toBe(await sha256Of(new Uint8Array(130).fill(7)));
  });
});

describe("paddingOf", () => {
  // From 512 MB on the length in bits does not fit into 32 of them.
  it.each([
    ["512 MB", 2 ** 29, 2n ** 32n],
    ["5 GB", 5 * 2 ** 30, 5n * 2n ** 33n],
  ])("ends with the length of %s in bits, as a number of 64 bits", (_size, bytes, bits) => {
    const padding = paddingOf(bytes);
    const end = new DataView(padding.buffer, padding.length - 8);
    expect(end.getBigUint64(0)).toBe(bits);
  });
});
