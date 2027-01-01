// The text of a page, which lies behind its picture: whoever scanned the book had it read by a program. Most files also say where each
// line stands, and that tells the paragraphs better than the few marks in the text.
import type { Bytes } from "@app/core/contracts";
import { findParagraphs, joinCutTexts, type PlacedLine } from "@app/engines/books";
import { unpackBzz } from "../coder/unpack-bzz.ts";
import { b24 } from "../document/large-numbers.ts";
import type { Chunk } from "../document/read-chunks.ts";
import { MOST_BYTES_OF_LIST } from "../limits.ts";
import { findLines } from "./find-lines.ts";

/** The box of a line is as high as its letters, and "on" is half as high as "Oh!". Only twice as much is another size. */
const OTHER_SIZE = 1;

/** Returns the paragraphs of a page, none when it has no text. */
export function readText(chunks: readonly Chunk[]): readonly string[] {
  const bytes = findTextBytes(chunks);
  if (bytes === undefined) return [];
  const end = 3 + b24(bytes, 0);
  const text = bytes.subarray(3, end);
  // Behind the text stands the number of a version, and then the boxes.
  const groups = findLines(bytes.subarray(end + 1), text);
  return groups.length > 0
    ? groups.flatMap((lines) => findParagraphs(lines.map(cleanLine).filter(hasText), OTHER_SIZE))
    : splitAtMarks(new TextDecoder().decode(text));
}

function findTextBytes(chunks: readonly Chunk[]): Bytes | undefined {
  const plain = chunks.find(({ name }) => name === "TXTa");
  if (plain !== undefined) return plain.bytes;
  const packed = chunks.find(({ name }) => name === "TXTz");
  return packed === undefined ? undefined : unpackBzz(packed.bytes, MOST_BYTES_OF_LIST);
}

/** Between columns, regions and paragraphs stand marks from the time of the teleprinter, and every line has an end. */
function splitAtMarks(text: string): readonly string[] {
  // eslint-disable-next-line no-control-regex -- because these are the marks
  const groups = text.split(/[\x0B\x0C\x1D\x1F]|\n\s*\n/);
  return groups
    .map((group) => group.split("\n").map(clean).filter(Boolean))
    .filter((lines) => lines.length > 0)
    .map((lines) => lines.reduce(joinCutTexts));
}

const cleanLine = (line: PlacedLine): PlacedLine => ({ ...line, text: clean(line.text) });
const hasText = ({ text }: PlacedLine): boolean => text !== "";

/** Takes the marks out of a line. */
const clean = (text: string): string =>
  // eslint-disable-next-line no-control-regex -- because these are the marks
  text.replace(/[\s\x00-\x1F]+/g, " ").trim();
