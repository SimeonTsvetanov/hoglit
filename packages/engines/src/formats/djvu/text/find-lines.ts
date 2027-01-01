// Where the lines of a page stand. The file has a box for the page, in it boxes for columns and paragraphs, then lines, words and letters,
// each measured from the box before it or around it.
import type { Bytes } from "@app/core/contracts";
import type { PlacedLine } from "@app/engines/books";
import { b16, b24 } from "../document/large-numbers.ts";

/** The kinds of boxes, from the page down to a letter. */
const [PAGE, REGION, PARAGRAPH, LINE] = [1, 3, 4, 5];
/** So many bytes say what a box is. */
const LENGTH = 17;

interface Box {
  readonly kind: number;
  readonly left: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
  /** Where its text stands, in bytes. */
  readonly textFrom: number;
  readonly textTo: number;
}

/** A box whose inner boxes are being read. */
interface OpenBox {
  readonly box: Box;
  left: number;
  before: Box | undefined;
}

/** Around everything. */
const WORLD: Box = {
  ...{ kind: 0, left: 0, bottom: 0, width: 0, height: 0 },
  ...{ textFrom: 0, textTo: 0 },
};

/** Returns the lines in groups: a region or a paragraph begins a new one. Without a box for each line there are none. */
export function findLines(boxes: Bytes, text: Bytes): readonly (readonly PlacedLine[])[] {
  const groups: PlacedLine[][] = [];
  const decoder = new TextDecoder();
  const open: OpenBox[] = [{ box: WORLD, left: 1, before: undefined }];
  for (let at = 0; at + LENGTH <= boxes.length; at += LENGTH) {
    while (open.at(-1)?.left === 0) open.pop();
    const around = open.at(-1);
    if (around === undefined) break;
    const box = readBox(boxes.subarray(at, at + LENGTH), around);
    around.left -= 1;
    around.before = box;
    open.push({ box, left: b24(boxes, at + 14), before: undefined });
    if (box.kind === REGION || box.kind === PARAGRAPH) groups.push([]);
    if (box.kind !== LINE) continue;
    if (groups.length === 0) groups.push([]);
    const { left, bottom, height, textFrom, textTo } = box;
    const words = decoder.decode(text.subarray(textFrom, textTo));
    groups.at(-1)?.push({ text: words, left, bottom, height });
  }
  return groups.filter((lines) => lines.length > 0);
}

/** Reads where a box lies: under the one before it, beside it, or in the upper left corner of the one around it. */
function readBox(bytes: Bytes, { box: around, before }: OpenBox): Box {
  const kind = bytes[0] ?? 0;
  const [across = 0, down = 0, width = 0, height = 0, skipped = 0] = [1, 3, 5, 7, 9].map(
    (at) => b16(bytes, at) - 0x80_00,
  );
  const textFrom = (before?.textTo ?? around.textFrom) + skipped;
  const textTo = textFrom + b24(bytes, 11);
  const size = { kind, width, height, textFrom, textTo };
  if (before === undefined) {
    const top = around.bottom + around.height;
    return { ...size, left: around.left + across, bottom: top - down - height };
  }
  const isUnder = kind === PAGE || kind === PARAGRAPH || kind === LINE;
  return isUnder
    ? { ...size, left: before.left + across, bottom: before.bottom - down - height }
    : { ...size, left: before.left + before.width + across, bottom: before.bottom + down };
}
