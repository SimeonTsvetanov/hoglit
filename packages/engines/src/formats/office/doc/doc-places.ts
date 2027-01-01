// What hangs at a letter of a DOC: a note, a box with a text, a shape with a picture, a place to which links lead. Each has a list of
// places in the text, and the texts of notes and boxes stand behind the main one, in the same order as their marks.
import type { Bytes } from "@app/core/contracts";
import { u16, u32 } from "@app/engines/books";
import type { DocMap } from "./doc-map.ts";
import { type DocPicture, TEXT_STREAM } from "./doc-pictures.ts";
import { readShapes } from "./drawings.ts";
import { readPlaces, text16 } from "./numbers.ts";

/** A part of the text, counted in letters. */
export interface TextPart {
  readonly from: number;
  readonly to: number;
}

/** What hangs where. */
export interface DocPlaces {
  /** The text of the note whose mark stands at a letter, by that letter. */
  readonly notes: ReadonlyMap<number, TextPart>;
  /** The text in the box that hangs at a letter. */
  readonly boxes: ReadonlyMap<number, TextPart>;
  readonly shapes: ReadonlyMap<number, DocPicture>;
  /** The names of the places that begin at a letter. */
  readonly goals: ReadonlyMap<number, readonly string[]>;
}

/** Reads all of them. */
export function readDocPlaces(main: Bytes, tables: Bytes, map: DocMap): DocPlaces {
  const shapeAt = readPlaces(tables, map.region("shapePlaces"), 26);
  const shapes = shapeAt.things.map((thing, number) => ({
    at: shapeAt.places[number] ?? 0,
    id: u32(tables, thing),
  }));
  const pictures = readShapes(tables, map.region("drawings"), main);
  const boxes = readBoxes(tables, map);
  return {
    notes: new Map([...readNotes(tables, map, "footnote"), ...readNotes(tables, map, "endnote")]),
    boxes: collect(shapes, ({ id }) => boxes.get(id)),
    shapes: collect(shapes, ({ id }) => {
      const place = pictures.get(id);
      return place && { stream: TEXT_STREAM, ...place };
    }),
    goals: readGoals(tables, map),
  };
}

interface HungShape {
  readonly at: number;
  readonly id: number;
}

function collect<Thing>(
  shapes: readonly HungShape[],
  find: (shape: HungShape) => Thing | undefined,
): ReadonlyMap<number, Thing> {
  const found = new Map<number, Thing>();
  for (const shape of shapes) {
    const thing = find(shape);
    if (thing !== undefined) found.set(shape.at, thing);
  }
  return found;
}

function readNotes(
  tables: Bytes,
  map: DocMap,
  kind: "footnote" | "endnote",
): readonly (readonly [number, TextPart])[] {
  const marks = readPlaces(tables, map.region(`${kind}Marks`), 2);
  const texts = readPlaces(tables, map.region(`${kind}Texts`), 0);
  const all = map.textAt(`${kind}s`);
  return marks.things.map((_, number) => [
    marks.places[number] ?? 0,
    partOf(all, texts.places[number], texts.places[number + 1]),
  ]);
}

/** The texts of the boxes, by the number of the shape in which each stands. */
function readBoxes(tables: Bytes, map: DocMap): ReadonlyMap<number, TextPart> {
  const list = readPlaces(tables, map.region("boxTexts"), 22);
  const all = map.textAt("boxes");
  return new Map(
    list.things.map((thing, number) => [
      u32(tables, thing + 14),
      partOf(all, list.places[number], list.places[number + 1]),
    ]),
  );
}

const partOf = (all: TextPart, from = 0, to = 0): TextPart => ({
  from: Math.min(all.to, all.from + from),
  to: Math.min(all.to, all.from + to),
});

/** The names of the places stand in one list, and where they are in another. */
function readGoals(tables: Bytes, map: DocMap): ReadonlyMap<number, readonly string[]> {
  const goals = new Map<number, string[]>();
  const { from, length } = map.region("bookmarkNames");
  const { places } = readPlaces(tables, map.region("bookmarkPlaces"), 4);
  let at = from + 6;
  for (const place of places.slice(0, -1)) {
    if (length === 0 || at >= from + length) break;
    const letters = u16(tables, at);
    const name = text16(tables, at + 2, letters);
    at += 2 + letters * 2 + u16(tables, from + 4);
    goals.set(place, [...(goals.get(place) ?? []), name]);
  }
  return goals;
}
