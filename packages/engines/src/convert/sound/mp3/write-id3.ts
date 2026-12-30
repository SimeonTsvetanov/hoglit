// Writes what an MP3 says about itself: ID3 of the version 2.3, which old players and cars know too. Its layout is that of id3.org, and as
// ffmpeg writes and Media3 reads it.
import type { Bytes, RecordingChapter } from "@app/core/contracts";
import { joinBytes } from "@app/engines/books";
import { asciiOf, uint16, uint32 } from "../numbers.ts";
import type { AboutSound } from "../track.ts";

/** A list of chapters can hold so many, because their number is one byte. */
const MOST_IN_LIST = 255;
const FRONT_COVER = 3;
const TOP_AND_ORDERED = 3;
/** The place of a chapter in bytes, which nobody uses. */
const NO_PLACE = 0xffffffff;
/** An empty stretch behind the tag lets other programs change it without writing the file anew. */
const ROOM = 1024;

/** Writes the tag. */
export function writeId3(
  about: AboutSound,
  kept: ReadonlyMap<string, string>,
  seconds: number,
): Bytes {
  const { title, album, authors, cover, place, chapters } = about;
  const said = new Map(kept);
  const author = authors.join(", ");
  said.set("TIT2", title).set("TALB", album).set("TPE1", author).set("TPE2", author);
  if (!said.has("TCON")) said.set("TCON", "Audiobook");
  if (place) said.set("TRCK", `${String(place.number)}/${String(place.count)}`);
  const parts = [...said].filter(([, text]) => text !== "").map(([id, text]) => textPart(id, text));
  if (cover) {
    const kind = [Uint8Array.of(0), asciiOf(cover.mediaType), Uint8Array.of(0, FRONT_COVER, 0)];
    parts.push(partOf("APIC", ...kind, cover.bytes));
  }
  if (chapters.length > 1) parts.push(...chapterParts(chapters, seconds));
  const content = joinBytes([...parts, new Uint8Array(ROOM)]);
  const size = [21, 14, 7, 0].map((bits) => (content.length >>> bits) & 127);
  return joinBytes([asciiOf("ID3"), Uint8Array.of(3, 0, 0, ...size), content]);
}

const partOf = (id: string, ...content: readonly Bytes[]): Bytes => {
  const bytes = joinBytes(content);
  return joinBytes([asciiOf(id), uint32(bytes.length), uint16(0), bytes]);
};

/** Plain letters in one byte each, all others in UTF-16: the version 2.3 knows no UTF-8. */
function textPart(id: string, text: string): Bytes {
  if (/^[\0-\x7f]*$/.test(text)) return partOf(id, Uint8Array.of(0), asciiOf(text));
  const units = Uint8Array.from({ length: text.length * 2 }, (_, at) => {
    const unit = text.charCodeAt(at >> 1);
    return at & 1 ? unit >> 8 : unit & 255;
  });
  return partOf(id, Uint8Array.of(1, 0xff, 0xfe), units);
}

/** The list of the chapters, and then each of them. */
function chapterParts(chapters: readonly RecordingChapter[], seconds: number): readonly Bytes[] {
  const names = chapters.map((_, at) => asciiOf(`c${String(at)}\0`));
  // A list of lists would be allowed, and programs lose all chapters over it. Without any list they go by the times.
  const lists =
    names.length > MOST_IN_LIST
      ? []
      : [partOf("CTOC", asciiOf("toc\0"), Uint8Array.of(TOP_AND_ORDERED, names.length), ...names)];
  const marks = chapters.map(({ title, startsAt }, at) => {
    const end = chapters[at + 1]?.startsAt ?? seconds;
    const times = [startsAt, end].map((time) => uint32(Math.round(time * 1000)));
    const places = [uint32(NO_PLACE), uint32(NO_PLACE)];
    return partOf(
      "CHAP",
      names[at] ?? new Uint8Array(),
      ...times,
      ...places,
      textPart("TIT2", title),
    );
  });
  return [...lists, ...marks];
}
