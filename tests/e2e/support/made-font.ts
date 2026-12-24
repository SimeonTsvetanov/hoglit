// Makes a font: a TTF in which every letter is the same box. No font file of others comes into the repository, and a test can
// say what the font calls itself, how heavy it is and which letters it has.
import type { FileToPick } from "./given-files.ts";

/** What a made-up font says of itself. */
export interface MadeFont {
  readonly family: string;
  readonly weight?: number;
  readonly isItalic?: boolean;
  /** Whether it has Cyrillic letters too. */
  readonly hasCyrillic?: boolean;
  /** How wide its letters are, in thousandths of their size. */
  readonly width?: number;
}

type Numbers = readonly number[];
const u16 = (...values: Numbers): Numbers => values.flatMap((one) => [(one >> 8) & 255, one & 255]);
const u32 = (...values: Numbers): Numbers =>
  values.flatMap((one) => u16(Math.floor(one / 65_536), one % 65_536));
const tag = (text: string): Numbers => [...Buffer.from(text, "latin1")];
const utf16 = (text: string): Numbers => u16(...Array.from(text, (one) => one.charCodeAt(0)));
const zeros = (count: number): Numbers => Array.from({ length: count }, () => 0);

const LATIN = [0x20, 0x7e] as const;
const CYRILLIC = [0x410, 0x44f] as const;

/** Lists the letters, each range with drawings that follow one another, in the form 4. */
function writeLetters(ranges: readonly (readonly [number, number])[]): Numbers {
  let next = 1;
  const parts = ranges.map(([first, last]) => {
    const shift = (next - first) & 0xffff;
    next += last - first + 1;
    return { first, last, shift };
  });
  const all = [...parts, { first: 0xffff, last: 0xffff, shift: 1 }];
  const count = all.length;
  const largest = 2 ** Math.floor(Math.log2(count));
  const list = [
    ...u16(count * 2, largest * 2, Math.log2(largest), (count - largest) * 2),
    ...u16(...all.map(({ last }) => last), 0),
    ...u16(...all.map(({ first }) => first)),
    ...u16(...all.map(({ shift }) => shift)),
    ...u16(...all.map(() => 0)),
  ];
  return [...u16(0, 1, 3, 1), ...u32(12), ...u16(4, list.length + 6, 0), ...list];
}

function writeNames(family: string, style: string): Numbers {
  const names = [
    [1, family],
    [2, style],
    [4, `${family} ${style}`],
    [6, "MadeUp"],
  ] as const;
  let at = 0;
  const rows = names.flatMap(([id, text]) => {
    const row = u16(3, 1, 0x409, id, text.length * 2, at);
    at += text.length * 2;
    return row;
  });
  return [
    ...u16(0, names.length, 6 + rows.length),
    ...rows,
    ...names.flatMap(([, text]) => utf16(text)),
  ];
}

/** Puts the tables one behind another, each at a place that can be divided by four. */
function writeFile(tables: Readonly<Record<string, Numbers>>): Buffer {
  const list = Object.entries(tables).toSorted(([one], [other]) => (one < other ? -1 : 1));
  const largest = 2 ** Math.floor(Math.log2(list.length));
  const search = u16(list.length, largest * 16, Math.log2(largest), (list.length - largest) * 16);
  let at = 12 + 16 * list.length;
  const rows: Numbers[] = [];
  const bodies: Numbers[] = [];
  for (const [name, bytes] of list) {
    const whole = [...bytes, ...zeros((4 - (bytes.length % 4)) % 4)];
    let sum = 0;
    for (let word = 0; word < whole.length; word += 4) {
      sum = (sum + Buffer.from(whole.slice(word, word + 4)).readUInt32BE()) % 2 ** 32;
    }
    rows.push([...tag(name), ...u32(sum, at, bytes.length)]);
    bodies.push(whole);
    at += whole.length;
  }
  return Buffer.from([...u32(0x10000), ...search, ...rows.flat(), ...bodies.flat()]);
}

/** Returns the file of a made-up font. */
export function madeFont(name: string, about: MadeFont): FileToPick {
  const { family, weight = 400, isItalic = false, hasCyrillic = false, width = 700 } = about;
  const ranges = hasCyrillic ? [LATIN, CYRILLIC] : [LATIN];
  const count = 1 + ranges.reduce((sum, [first, last]) => sum + last - first + 1, 0);
  const [right, top] = [width - 100, 700];
  // One outline of four points: a box that stands on the line.
  const box = [
    ...u16(1, 50, 0, right, top, 3, 0),
    ...[1, 1, 1, 1],
    ...u16(50, right - 50, 0, (50 - right) & 0xffff),
    ...u16(0, 0, top, 0),
  ];
  const [italic, bold] = [isItalic ? 1 : 0, weight >= 600 ? 1 : 0];
  const selection = italic | (bold << 5) | (italic + bold === 0 ? 64 : 0);
  const os2 = [
    ...u16(4, width, weight, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 250, 0),
    ...zeros(10),
    ...u32(1, 0, 0, 0),
    ...tag("NONE"),
    ...u16(selection, 0x20, hasCyrillic ? 0x44f : 0x7e, 800, 0x10000 - 200, 0, 800, 200),
    ...u32(1, 0),
    ...u16(500, 700, 0, 0x20, 1),
  ];
  const buffer = writeFile({
    "OS/2": os2,
    cmap: writeLetters(ranges),
    glyf: Array.from({ length: count }, () => box).flat(),
    head: [
      ...u32(0x10000, 0x10000, 0, 0x5f0f3cf5),
      ...u16(3, 1000),
      ...zeros(16),
      ...u16(50, 0, right, top, bold | (italic << 1), 8, 2, 1, 0),
    ],
    hhea: [
      ...u32(0x10000),
      ...u16(800, 0x10000 - 200, 0, width, 50, 50, right, 1, 0, 0),
      ...zeros(10),
      ...u16(count),
    ],
    hmtx: Array.from({ length: count }, () => u16(width, 50)).flat(),
    loca: Array.from({ length: count + 1 }, (_, index) => u32(index * box.length)).flat(),
    maxp: [...u32(0x10000), ...u16(count, 4, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    name: writeNames(family, isItalic ? "Italic" : "Regular"),
    post: [...u32(0x30000, 0), ...u16(0, 0), ...zeros(20)],
  });
  return { name, mimeType: "", buffer };
}
