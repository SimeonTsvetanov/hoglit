import { expect, it } from "vitest";
import { unpackPalm } from "./unpack-palm.ts";

const bytesOf = (text: string): readonly number[] => [...new TextEncoder().encode(text)];
const unpack = (packed: readonly number[], limit = 100): string | undefined => {
  const text = unpackPalm(Uint8Array.from(packed), limit);
  return text && new TextDecoder().decode(text);
};

it.each([
  ["letters as they are", bytesOf("sea"), "sea"],
  ["bytes behind their number", [2, 0xd0, 0xbc, 0x61], "мa"],
  ["a space with its letter", [0x61, 0xe2], "a b"],
  [
    "what has stood there, by its distance and its length",
    [...bytesOf("sea "), 0x80, 0x21],
    "sea sea ",
  ],
  ["what overlaps itself", [0x2a, 0x80, 0x0f], "*".repeat(11)],
])("unpacks %s", (_, packed, text) => {
  expect(unpack(packed)).toBe(text);
});

it.each([
  ["points in front of its beginning", [0x61, 0x80, 0x11]],
  ["points at itself", [0x61, 0x80, 0x01]],
  ["is longer than it may be", bytesOf("a".repeat(101))],
])("gives up when a text %s", (_, packed) => {
  expect(unpack(packed)).toBeUndefined();
});
