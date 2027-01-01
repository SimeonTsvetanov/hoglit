// Which settings hold where. A DOC keeps them in pages of 512 bytes: places in the stream at the beginning of a page, settings at its end,
// and a list of all pages in the stream of the tables.
import type { Bytes } from "@app/core/contracts";
import { u16, u32, u8 } from "@app/engines/books";
import type { Region } from "./doc-map.ts";
import { readPlaces } from "./numbers.ts";

/** A part of the stream in which the same settings hold. */
export interface Run {
  /** Places in the stream "WordDocument". */
  readonly from: number;
  readonly to: number;
  readonly settings: Bytes;
  /** The number of its style, for a paragraph. */
  readonly style: number;
}

const PAGE = 512;
/** So many bytes say of a paragraph where its settings are: the place, and a height that only a printer needs. */
const PARAGRAPH_PLACE = 13;

/** Reads the settings of all letters. */
export const readLetterRuns = (main: Bytes, tables: Bytes, region: Region): readonly Run[] =>
  readRuns(main, tables, region, 1, readLetterSettings);

/** Reads the settings of all paragraphs. */
export const readParagraphRuns = (main: Bytes, tables: Bytes, region: Region): readonly Run[] =>
  readRuns(main, tables, region, PARAGRAPH_PLACE, readParagraphSettings);

/** Reads what stands in a page at a place, which is half of the real one. */
type ReadSettings = (page: Bytes, half: number) => Pick<Run, "settings" | "style">;

function readRuns(
  main: Bytes,
  tables: Bytes,
  region: Region,
  size: number,
  read: ReadSettings,
): readonly Run[] {
  const runs: Run[] = [];
  for (const thing of readPlaces(tables, region, 4).things) {
    const start = (u32(tables, thing) & 0x3f_ff_ff) * PAGE;
    const page = main.subarray(start, start + PAGE);
    const count = u8(page, PAGE - 1);
    if ((count + 1) * 4 + count * size >= PAGE) continue;
    for (let number = 0; number < count; number += 1) {
      const from = u32(page, number * 4);
      const to = u32(page, (number + 1) * 4);
      if (to <= from) continue;
      runs.push({ from, to, ...read(page, u8(page, (count + 1) * 4 + number * size)) });
    }
  }
  return runs.sort((one, other) => one.from - other.from);
}

const NOTHING = { settings: new Uint8Array(), style: 0 };

function readLetterSettings(page: Bytes, half: number): Pick<Run, "settings" | "style"> {
  if (half === 0) return NOTHING;
  const at = half * 2;
  return { settings: page.subarray(at + 1, at + 1 + u8(page, at)), style: 0 };
}

/** The length is counted in pairs of bytes, and stands in a second byte when the first one is 0. */
function readParagraphSettings(page: Bytes, half: number): Pick<Run, "settings" | "style"> {
  if (half === 0) return NOTHING;
  const at = half * 2;
  const pairs = u8(page, at);
  const from = pairs === 0 ? at + 2 : at + 1;
  const to = pairs === 0 ? from + u8(page, at + 1) * 2 : from + pairs * 2 - 1;
  return { style: u16(page, from), settings: page.subarray(from + 2, to) };
}
