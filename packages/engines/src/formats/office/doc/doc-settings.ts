// The settings of letters and paragraphs in a DOC. Each is a number that says what is set and how long its value is, and then the value.
import type { Bytes } from "@app/core/contracts";
import { u16, u32, u8 } from "@app/engines/books";

/** One setting. */
export interface Setting {
  readonly name: number;
  /** Its value, when it has at most four bytes. */
  readonly value: number;
}

/** The settings that are read here, by the names that Microsoft gives to them without their "sprm". */
export const SETTING = {
  letterDeleted: 0x0800,
  letterIsData: 0x0806,
  letterBold: 0x0835,
  letterItalic: 0x0836,
  letterStruck: 0x0837,
  letterHidden: 0x083c,
  letterStruckTwice: 0x2a53,
  letterUnderlined: 0x2a3e,
  letterRaised: 0x2a48,
  letterStyle: 0x4a30,
  letterLanguage: 0x486d,
  letterLanguageLater: 0x4873,
  letterPicture: 0x6a03,
  letterSign: 0x6a09,
  paragraphStyle: 0x4600,
  paragraphSide: 0x2461,
  paragraphSideOld: 0x2403,
  paragraphDepth: 0x260a,
  paragraphList: 0x460b,
  paragraphOutline: 0x2640,
  paragraphInTable: 0x2416,
  paragraphEndsRow: 0x2417,
  paragraphEndsInnerCell: 0x244b,
  paragraphEndsInnerRow: 0x244c,
} as const;

/** How many bytes a value has, by the upper three bits of its name. 0 stands for a length that is written in front of it. */
const SIZES = [1, 1, 2, 4, 2, 2, 0, 3] as const;
/** The description of a table row has two bytes for its length, and counts one of them. */
const TABLE_ROW = 0xd608;
/** More changes of tabs than a byte can count have this length, and their real one has to be worked out. */
const [TABS, UNCOUNTED] = [0xc615, 255];

/** Goes through settings that stand one after another. */
export function* readSettings(bytes: Bytes): Generator<Setting> {
  let at = 0;
  while (at + 2 < bytes.length) {
    const name = u16(bytes, at);
    at += 2;
    const size = SIZES[name >> 13] ?? 1;
    if (size === 0) {
      at += lengthOfLong(bytes, at, name);
    } else {
      yield { name, value: size === 1 ? u8(bytes, at) : readValue(bytes, at, size) };
      at += size;
    }
  }
}

const readValue = (bytes: Bytes, at: number, size: number): number =>
  size === 2 ? u16(bytes, at) : u32(bytes, at);

function lengthOfLong(bytes: Bytes, at: number, name: number): number {
  if (name === TABLE_ROW) return u16(bytes, at) + 1;
  const length = u8(bytes, at);
  if (name !== TABS || length !== UNCOUNTED) return 1 + length;
  const deleted = u8(bytes, at + 1) * 4;
  return 2 + deleted + 1 + u8(bytes, at + 2 + deleted) * 3;
}
