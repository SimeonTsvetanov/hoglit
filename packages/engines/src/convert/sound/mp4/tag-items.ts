// What an M4B says about itself: the items of Apple, in the box `ilst`. Their names are those that ffmpeg and Apple's own programs write.
import type { Bytes } from "@app/core/contracts";
import { asciiOf, uint16, uint32 } from "../numbers.ts";
import type { AboutSound } from "../track.ts";
import { box, findBox, fullBox, listBoxes } from "./boxes.ts";

/** The kinds of values. */
const [PLAIN, TEXT, JPEG, PNG, NUMBER] = [0, 1, 13, 14, 21];
/** The number that says "audiobook" to a player of Apple. */
const AUDIOBOOK = 2;
/** Who reads it, the year, the kind, a description, a remark, the publisher and the rights: they go along as they are. */
const KEPT = [
  "\u00a9wrt",
  "\u00a9nrt",
  "\u00a9day",
  "\u00a9gen",
  "\u00a9cmt",
  "\u00a9pub",
  "desc",
  "ldes",
  "cprt",
];

/** Finds the items that go along. `lists` is the content of the box with everything. */
export function keptItems(lists: Bytes): readonly Bytes[] {
  const meta = findBox(lists, { from: 0, to: lists.length }, "udta", "meta");
  if (meta === undefined) return [];
  // Its version stands before the first box.
  const items = findBox(lists, { from: meta.from + 4, to: meta.to }, "ilst");
  if (items === undefined) return [];
  return listBoxes(lists, items)
    .filter(({ name }) => KEPT.includes(name))
    .map(({ name, from, to }) => box(name, lists.slice(from, to)));
}

/** Writes the box with all items. */
export function writeItems(about: AboutSound, kept: readonly Bytes[]): Bytes {
  const { title, album, authors, cover, place } = about;
  const author = authors.join(", ");
  const texts = [
    ["\u00a9nam", title],
    ["\u00a9alb", album],
    ["\u00a9ART", author],
    ["aART", author],
  ] as const;
  const items = texts.flatMap(([name, text]) =>
    text === "" ? [] : [item(name, TEXT, new TextEncoder().encode(text))],
  );
  if (place) {
    const numbers = [0, place.number, place.count, 0].map((value) => uint16(value));
    items.push(item("trkn", PLAIN, ...numbers));
  }
  items.push(...kept, item("stik", NUMBER, Uint8Array.of(AUDIOBOOK)));
  if (cover) items.push(item("covr", cover.mediaType === "image/png" ? PNG : JPEG, cover.bytes));
  const owner = [uint32(0), asciiOf("mdirappl"), new Uint8Array(9)];
  return fullBox("meta", {}, fullBox("hdlr", {}, ...owner), box("ilst", ...items));
}

const item = (name: string, kind: number, ...value: readonly Bytes[]): Bytes =>
  box(name, box("data", uint32(kind), uint32(0), ...value));
