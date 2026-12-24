// Reads real fonts: those that the app ships, which are WOFF2. Node can unpack them, and a WOFF and a TTF are made of them here.
import type { Bytes } from "@app/core/contracts";
import loraLatin from "@fontsource-variable/lora/files/lora-latin-wght-normal.woff2?inline";
import loraItalic from "@fontsource-variable/lora/files/lora-cyrillic-wght-italic.woff2?inline";
import { describe, expect, it } from "vitest";
import { isFontMark, openFont } from "./open-tables.ts";
import { readFileName } from "./read-file-name.ts";
import { readFont } from "./read-font.ts";

const read = async (address: string): Promise<Bytes> =>
  new Uint8Array(await (await fetch(address)).arrayBuffer());

const LORA = await read(loraLatin);
const LORA_CYRILLIC_ITALIC = await read(loraItalic);

const deflate = async (plain: Bytes): Promise<Bytes> => {
  const packing = new Blob([plain]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(packing).arrayBuffer());
};

/** Puts the tables that are read into another container. */
async function repack(source: Bytes, kind: "ttf" | "woff"): Promise<Bytes> {
  const { tables = new Map<string, DataView>() } = await openFont(source);
  const isWoff = kind === "woff";
  const [head, entry] = isWoff ? [44, 20] : [12, 16];
  const file = await Promise.all(
    [...tables].map(async ([tag, { buffer, byteOffset, byteLength }]) => {
      const plain = new Uint8Array(buffer, byteOffset, byteLength) as Bytes; // because a view does not say what it lies on
      return { tag, plain, kept: isWoff ? await deflate(plain) : plain };
    }),
  );
  let at = head + entry * file.length;
  const bytes = new Uint8Array(at + file.reduce((sum, { plain }) => sum + plain.length + 20, 0));
  const view = new DataView(bytes.buffer);
  bytes.set(isWoff ? new TextEncoder().encode("wOFF") : [0, 1, 0, 0]);
  view.setUint16(isWoff ? 12 : 4, file.length);
  for (const [index, { tag, plain, kept }] of file.entries()) {
    const row = head + index * entry;
    bytes.set(new TextEncoder().encode(tag), row);
    const numbers = isWoff ? [at, kept.length, plain.length] : [0, at, plain.length];
    for (const [column, number] of numbers.entries()) view.setUint32(row + 4 + column * 4, number);
    bytes.set(kept, at);
    at += kept.length;
  }
  return bytes;
}

describe("what a font says of itself", () => {
  it.each(["ttf", "woff", "woff2"] as const)("is read from a %s", async (kind) => {
    const latin = kind === "woff2" ? LORA : await repack(LORA, kind);
    const cyrillic =
      kind === "woff2" ? LORA_CYRILLIC_ITALIC : await repack(LORA_CYRILLIC_ITALIC, kind);
    expect(isFontMark(latin)).toBe(true);
    expect(await readFont(latin, "x")).toEqual({
      family: "Lora",
      weight: "400 700",
      style: "normal",
      hasCyrillic: false,
    });
    expect(await readFont(cyrillic, "x")).toMatchObject({ style: "italic", hasCyrillic: true });
  });

  it("is nothing when the file ends too early or is something else", async () => {
    expect(await readFont((await repack(LORA, "ttf")).subarray(0, 300), "x")).toBeUndefined();
    const letter = new TextEncoder().encode("Dear reader, this is no font.");
    expect(isFontMark(letter)).toBe(false);
    expect(isFontMark(new Uint8Array())).toBe(false);
  });
});

it.each([
  ["Lora-BoldItalic.woff2", "Lora", "700", "italic"],
  ["PT_Serif-Regular.woff2", "PT Serif", "400", "normal"],
  ["lora-v35-cyrillic_latin-600italic.woff2", "lora", "600", "italic"],
  ["Literata SemiBold.woff2", "Literata", "600", "normal"],
  ["EBGaramond[wght].woff2", "EBGaramond", "400", "normal"],
  ["Bold.woff2", "Bold", "700", "normal"],
  ["Лазурски-Bold.woff2", "Лазурски", "700", "normal"],
])("the name of the file %s says what it can", (file, family, weight, style) => {
  expect(readFileName(file)).toEqual({ family, weight, style });
});
