// What a font says of itself: its family, its weight, whether it slants, and whether it has Bulgarian letters.
import type { Bytes } from "@app/core/contracts";
import type { OwnFontFile } from "@app/core/library";
import { type FontTables, openFont } from "./open-tables.ts";
import { readFileName } from "./read-file-name.ts";

/** What is known of a file of a font. */
export interface AboutFont extends Pick<OwnFontFile, "style" | "weight"> {
  readonly family: string;
  /** Missing when the file does not let it be read. The browser that draws the letters can tell (try-font.ts). */
  readonly hasCyrillic: boolean | undefined;
}

/** The small letters of the Bulgarian alphabet: from "а" to "ю" without two of other languages, and "я". */
const FIRST = 0x430;
const LETTERS = Array.from({ length: 32 }, (_, index) => FIRST + index).filter(
  (code) => code !== 0x44b && code !== 0x44d,
);

/**
 * Reads what a file says of the font in it. Where it says nothing, or this browser cannot unpack it, the name of the file has to
 * do: "Lora-BoldItalic.woff2".
 *
 * @returns Nothing when it is no font, or a broken one.
 */
export async function readFont(bytes: Bytes, fileName: string): Promise<AboutFont | undefined> {
  const named = readFileName(fileName);
  try {
    const { names, tables } = await openFont(bytes);
    if (!names.has("cmap")) return undefined;
    if (tables === undefined) {
      // Every weight between the two: the browser takes what the file has of them.
      return { ...named, ...(names.has("fvar") && { weight: "1 1000" }), hasCyrillic: undefined };
    }
    return {
      family: readFamily(tables) ?? named.family,
      weight: readWeight(tables) ?? named.weight,
      style: isSlanted(tables) ? "italic" : "normal",
      hasCyrillic: hasLetters(tables, LETTERS),
    };
  } catch {
    return undefined; // it ended too early, or a table is not what it says
  }
}

/** The numbers of the names: the family without its weights, and the older one that may have them. */
const FAMILY_NAMES = [16, 1];
const WINDOWS = 3;
const ENGLISH = 0x409;

function readFamily(tables: FontTables): string | undefined {
  const table = tables.get("name");
  if (table === undefined) return undefined;
  const texts = table.getUint16(4);
  const found = Array.from({ length: table.getUint16(2) }, (_, index) => {
    const at = 6 + index * 12;
    const platform = table.getUint16(at);
    return {
      platform,
      language: table.getUint16(at + 4),
      name: table.getUint16(at + 6),
      text: () => {
        const from = table.byteOffset + texts + table.getUint16(at + 10);
        const bytes = new Uint8Array(table.buffer, from, table.getUint16(at + 8));
        return new TextDecoder(platform === 1 ? "macintosh" : "utf-16be").decode(bytes).trim();
      },
    };
  });
  const rank = (one: (typeof found)[number]): number =>
    (one.platform === WINDOWS ? 0 : 2) + (one.language === ENGLISH ? 0 : 1);
  for (const wanted of FAMILY_NAMES) {
    const [best] = found
      .filter(({ name }) => name === wanted)
      .toSorted((one, other) => rank(one) - rank(other));
    const text = best?.text();
    if (text) return text;
  }
  return undefined;
}

function readWeight(tables: FontTables): string | undefined {
  const axis = readWeightAxis(tables.get("fvar"));
  if (axis !== undefined) return axis;
  const said = tables.get("OS/2")?.getUint16(4);
  if (said === undefined || said === 0) return undefined;
  // Some old fonts count from 1 to 9.
  return String(Math.min(said < 10 ? said * 100 : said, 1000));
}

/** Reads from where to where the weight of a variable font goes. */
function readWeightAxis(table: DataView | undefined): string | undefined {
  if (table === undefined) return undefined;
  const [first, count, size] = [table.getUint16(4), table.getUint16(8), table.getUint16(10)];
  for (let index = 0; index < count; index += 1) {
    const at = first + index * size;
    // "wght" as a number.
    if (table.getUint32(at) !== 0x77676874) continue;
    const [least, most] = [table.getInt32(at + 4), table.getInt32(at + 12)].map((part) =>
      Math.round(part / 65_536),
    );
    return `${String(least)} ${String(most)}`;
  }
  return undefined;
}

function isSlanted(tables: FontTables): boolean {
  const selection = tables.get("OS/2")?.getUint16(62) ?? 0;
  const macStyle = tables.get("head")?.getUint16(44) ?? 0;
  const [italic, oblique, italicOfMac] = [1, 1 << 9, 2];
  return (selection & (italic | oblique)) !== 0 || (macStyle & italicOfMac) !== 0;
}

/** Says whether a font can draw every one of these letters. */
function hasLetters(tables: FontTables, letters: readonly number[]): boolean {
  const table = tables.get("cmap");
  if (table === undefined) return false;
  const lists = Array.from({ length: table.getUint16(2) }, (_, index) => {
    const at = table.getUint32(4 + index * 8 + 4);
    return new DataView(table.buffer, table.byteOffset + at, table.byteLength - at);
  });
  return letters.every((code) => lists.some((list) => drawingOf(list, code) !== 0));
}

/** Returns the number of the drawing for a letter, or 0. Knows the two forms in which a font of today lists its letters. */
function drawingOf(list: DataView, code: number): number {
  const format = list.getUint16(0);
  if (format === 4) return drawingInRanges(list, code);
  if (format !== 12) return 0;
  for (let index = 0; index < list.getUint32(12); index += 1) {
    const at = 16 + index * 12;
    const first = list.getUint32(at);
    if (code >= first && code <= list.getUint32(at + 4)) {
      return list.getUint32(at + 8) + code - first;
    }
  }
  return 0;
}

function drawingInRanges(list: DataView, code: number): number {
  const bytes = list.getUint16(6); // twice the number of the ranges
  for (let at = 14; at < 14 + bytes; at += 2) {
    if (code > list.getUint16(at)) continue;
    const first = list.getUint16(at + bytes + 2);
    if (code < first) return 0;
    const shift = list.getUint16(at + 2 * bytes + 2);
    const way = list.getUint16(at + 3 * bytes + 2);
    if (way === 0) return (code + shift) & 0xffff;
    const drawing = list.getUint16(at + 3 * bytes + 2 + way + 2 * (code - first));
    return drawing === 0 ? 0 : (drawing + shift) & 0xffff;
  }
  return 0;
}
