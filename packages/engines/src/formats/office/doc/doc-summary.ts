// What a DOC says of itself: its title and its author, in a stream of its own that all old programs of Office write in the same way.
import type { Bytes } from "@app/core/contracts";
import { u16, u32 } from "@app/engines/books";
import { decodePage, USUAL_PAGE } from "../rtf/rtf-letters.ts";
import { text16 } from "./numbers.ts";

/** The name of that stream. */
export const SUMMARY = "\x05SummaryInformation";

const [PAGE, TITLE, AUTHOR] = [1, 2, 4];
const [LETTERS, WIDE_LETTERS] = [0x1e, 0x1f];
/** No file has more facts than this. */
const MOST_FACTS = 100;

/** Reads the title and the author. Each is empty when nothing is said. */
export function readSummary(bytes: Bytes): { readonly title: string; readonly authors: string } {
  const start = u32(bytes, 44);
  const places = new Map<number, number>();
  for (let at = 0; at < Math.min(u32(bytes, start + 4), MOST_FACTS); at += 1) {
    const line = start + 8 + at * 8;
    places.set(u32(bytes, line), start + u32(bytes, line + 4));
  }
  const pageAt = places.get(PAGE);
  const page = pageAt === undefined ? USUAL_PAGE : u16(bytes, pageAt + 4);
  const read = (fact: number): string => {
    const at = places.get(fact);
    if (at === undefined) return "";
    const length = u32(bytes, at + 4);
    const kind = u16(bytes, at);
    if (kind === WIDE_LETTERS) return endAtZero(text16(bytes, at + 8, length));
    if (kind !== LETTERS) return "";
    return endAtZero(decodePage(bytes.subarray(at + 8, at + 8 + length), page));
  };
  return { title: read(TITLE), authors: read(AUTHOR) };
}

const endAtZero = (text: string): string => text.split("\0", 1)[0] ?? "";
