import { describe, expect, it } from "vitest";
import { measurePicture } from "./picture-size.ts";

const bytesOf = (hex: string) =>
  Uint8Array.from(hex.match(/[\da-f]{2}/g) ?? [], (two) => Number.parseInt(two, 16));

/** The beginnings of pictures that Pillow 13 has written, 2026-12-25. */
const PICTURES = [
  ["image/png", 300, 7000, "89504e470d0a1a0a0000000d494844520000012c00001b58"],
  [
    "image/jpeg",
    640,
    481,
    "ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffdb0043010909090c0b0c180d0d1832211c213232323232323232323232323232323232323232323232323232323232323232323232323232323232323232323232323232ffc000110801e10280",
  ],
  [
    "image/jpeg",
    641,
    480,
    "ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffdb0043010909090c0b0c180d0d1832211c213232323232323232323232323232323232323232323232323232323232323232323232323232323232323232323232323232ffc200110801e00281",
  ],
  ["image/gif", 513, 2, "47494638376101020200"],
  ["image/webp", 700, 33, "52494646c80000005745425056503820bc000000300b009d012abc022100"],
  ["image/webp", 701, 34, "5249464624000000574542505650384c170000002fbc420800"],
  ["image/webp", 7000, 35, "524946461005000057454250565038580a00000008000000571b00220000"],
] as const;

describe("the size of a picture", () => {
  it.each(PICTURES)("is read from the beginning of a %s", (mediaType, width, height, hex) => {
    expect(measurePicture(bytesOf(hex))).toEqual({ mediaType, width, height });
  });

  it("is read where the bytes lie inside others", () => {
    const [[, width, height, hex]] = PICTURES;
    expect(measurePicture(bytesOf(`0000${hex}`).subarray(2))).toMatchObject({ width, height });
  });

  it("is not known of anything else, nor of a picture that ends too early", () => {
    const drawing = "3c737667207769647468"; // "<svg width"
    expect(measurePicture(bytesOf(drawing))).toBeUndefined();
    expect(measurePicture(new Uint8Array())).toBeUndefined();
    for (const [, , , hex] of PICTURES) {
      expect(measurePicture(bytesOf(hex.slice(0, 16)))).toBeUndefined();
    }
  });
});
