// The contents of an FB2, which are the titles of its sections, and the chapter in which each id stands.
import {
  attributeOf,
  type ContentsLine,
  decodeText,
  elementsIn,
  makeElement,
  readMarkup,
  textOf,
} from "@app/engines/books";
import { holdsNotes } from "./cut-chapters.ts";
import type { Section, Span } from "./find-sections.ts";
import type { BookText } from "./open-text.ts";
import { nameSection } from "./translate-fb2.ts";

/** Titles of sections deeper than this are no help to find a chapter. */
const MOST_DEPTH = 4;

/** A part of a text, and what is needed to read it. */
type Source = Pick<BookText, "bytes" | "encoding">;

/** Lists the titles of the sections, and of the bodies behind the first one. An address is the id of a section. */
export function listContents(
  bodies: readonly Section[],
  source: Source,
): readonly ContentsLine<string>[] {
  return bodies.flatMap((body, index) => {
    if (index === 0) return body.sections.flatMap((section) => listSection(section, 0, source));
    const title = readTitle(body, source);
    const [first] = body.sections;
    const address = first && idOf(first, source);
    const line = title === "" ? [] : [{ title, depth: 0, address }];
    if (holdsNotes(body)) return line;
    return [...line, ...body.sections.flatMap((one) => listSection(one, line.length, source))];
  });
}

/** A section without a title has no line, and those in it stand in its place. It calls itself, and only a few levels deep. */
function listSection(
  section: Section,
  depth: number,
  source: Source,
): readonly ContentsLine<string>[] {
  if (section.depth > MOST_DEPTH) return [];
  const title = readTitle(section, source);
  const line = title === "" ? [] : [{ title, depth, address: idOf(section, source) }];
  const under = depth + line.length;
  return [...line, ...section.sections.flatMap((one) => listSection(one, under, source))];
}

function readTitle({ title }: Section, { bytes, encoding }: Source): string {
  if (title === undefined) return "";
  const written = readMarkup(decodeText(bytes.subarray(title.from, title.to), encoding));
  const lines = elementsIn(written, "p").map((line) => textOf(line, ["a"]));
  return lines.join(" ").replaceAll(/\s+/g, " ").trim();
}

function idOf({ attributes, number, start }: Section, { bytes, encoding }: Source): string {
  const written = bytes.subarray(start - attributes.length - 1, start - 1);
  const element = { ...makeElement("section"), attributes: decodeText(written, encoding) };
  return attributeOf(element, "id") ?? nameSection(number);
}

const ID = /\sid\s*=\s*(?:"([^"<>]{1,300})"|'([^'<>]{1,300})')/g;

/** Returns the chapter of each id that the file writes. Of two elements with the same one the first counts. */
export function mapIds(
  chapters: readonly Span[],
  { bytes, characters, encoding }: BookText,
): ReadonlyMap<string, number> {
  const ids = new Map<string, number>();
  let chapter = 0;
  for (const { index, 1: double, 2: single, 0: written } of characters.matchAll(ID)) {
    // The ids come in the order of the text, and the chapters too.
    while (index >= (chapters[chapter]?.to ?? Infinity)) chapter += 1;
    const span = chapters[chapter];
    if (span === undefined || index < span.from) continue;
    const length = (double ?? single ?? "").length;
    const end = index + written.length - 1;
    const id = decodeText(bytes.subarray(end - length, end), encoding);
    if (!ids.has(id)) ids.set(id, chapter);
  }
  return ids;
}
