// Makes a DOC for a test, the document of Word from 1997 to 2007. It is written from the same description as the reader, in the plainest way
// that is allowed: one page of settings for each paragraph and for each part of a line.
import { type Bytes, fillPlaces, joinAll, little, padTo, wide } from "../little-numbers.ts";
import {
  type DocList,
  type DocSetting,
  Tables,
  TEXT_AT,
  writeSettings,
  writeStyles,
} from "./doc-tables.ts";
import { type DrawnShape, drawInLine, drawShapes } from "./draw-shapes.ts";
import { packCompound } from "./pack-compound.ts";

/** A part of a paragraph. */
export type DocPiece =
  | string
  /** Letters with settings, each a number of Word with its value. */
  | { readonly text: string; readonly set: readonly DocSetting[] }
  /** A place to which links lead. */
  | { readonly place: string }
  | { readonly note: readonly DocLine[] }
  | { readonly picture: Uint8Array }
  /** A shape that hangs at the line, with a picture or with a text. */
  | { readonly floating: Uint8Array | readonly DocLine[] };

/** A paragraph. */
export interface DocLine {
  readonly pieces: readonly DocPiece[];
  /** The number of its style: 0 is a text, 1 and 2 are headings, and 3 is the title. */
  readonly style?: number;
  readonly set?: readonly DocSetting[];
  /** The sign at its end. */
  readonly end?: string;
}

/** What a made DOC holds. What is left out is right, or not there. */
export interface DocParts {
  readonly lines?: readonly DocLine[];
  readonly title?: string;
  readonly author?: string;
  readonly lists?: readonly DocList[];
  /** Bits that stand in the beginning, such as 0x100 for a password. */
  readonly flags?: number;
  /** The number of the version of Word. */
  readonly version?: number;
  /** Whether the letters are stored with one byte each. They have to be Latin ones then. */
  readonly isOneByte?: boolean;
}

const PAGE = 512;

/** Letters with the same settings, and where they stand. */
interface Stretch {
  readonly from: number;
  readonly to: number;
  readonly style: number;
  readonly settings: Bytes;
}

/** A text while it is laid out: one after another, as they stand in the file. */
class Layout {
  text = "";
  readonly letters: Stretch[] = [];
  readonly paragraphs: Stretch[] = [];
  readonly places: { readonly name: string; readonly at: number }[] = [];
  readonly notes: { readonly at: number; readonly lines: readonly DocLine[] }[] = [];
  readonly shapes: (DrawnShape & { readonly lines?: readonly DocLine[] })[] = [];
  readonly data: Uint8Array[] = [];
  #dataSize = 0;

  add(lines: readonly DocLine[]): void {
    for (const { pieces, style = 0, set = [], end = "\r" } of lines) {
      const from = this.text.length;
      for (const piece of pieces) this.#addPiece(piece);
      this.#addLetters(end, []);
      const settings = writeSettings(set);
      this.paragraphs.push({ from, to: this.text.length, style, settings });
    }
  }

  #addPiece(piece: DocPiece): void {
    const at = this.text.length;
    if (typeof piece === "string") this.#addLetters(piece, []);
    else if ("text" in piece) this.#addLetters(piece.text, piece.set);
    else if ("place" in piece) this.places.push({ name: piece.place, at });
    else if ("note" in piece) {
      this.notes.push({ at, lines: piece.note });
      this.#addLetters("\x02", [[0x0855, 1]]);
    } else if ("picture" in piece) {
      const drawn = drawInLine(piece.picture);
      this.#addLetters("\x01", [
        [0x6a03, ...little(this.#dataSize)],
        [0x0855, 1],
      ]);
      this.data.push(drawn);
      this.#dataSize += drawn.length;
    } else {
      const { floating } = piece;
      this.shapes.push(
        floating instanceof Uint8Array ? { at, picture: floating } : { at, lines: floating },
      );
      this.#addLetters("\x08", [[0x0855, 1]]);
    }
  }

  #addLetters(text: string, set: readonly DocSetting[]): void {
    const from = this.text.length;
    this.text += text;
    if (text === "") return;
    this.letters.push({ from, to: this.text.length, style: 0, settings: writeSettings(set) });
  }
}

/** Packs a DOC. */
export function makeDoc(parts: DocParts = {}): Bytes {
  const { lines = [{ pieces: ["Once there was a sea."] }], flags = 0, version = 0xc1 } = parts;
  const { title = "The sea", author = "Mira Hill", lists = [], isOneByte = false } = parts;
  const layout = new Layout();
  layout.add(lines);
  const main = layout.text.length;
  const noteStarts = addTexts(
    layout,
    layout.notes.map((note) => note.lines),
  );
  const boxes = layout.shapes.flatMap(({ lines: inside }, number) =>
    inside === undefined ? [] : [{ number, lines: inside }],
  );
  const boxStarts = addTexts(
    layout,
    boxes.map((box) => box.lines),
  );
  const tables = new Tables();
  tables.add(1, writeStyles());
  tables.add(33, writePieces(layout.text.length, isOneByte));
  tables.addNotes(layout.notes, main, noteStarts);
  tables.addPlaces(layout.places, main);
  tables.addLists(lists);
  const { stream, drawn } = writeStream(layout, tables, isOneByte);
  if (layout.shapes.length > 0) {
    tables.add(40, drawn.places);
    tables.add(50, drawn.drawings);
    const ids = boxes.map(({ number }) => fillPlaces(22, { 14: drawn.idOf(number) }));
    tables.add(56, joinAll(...boxStarts.map((at) => little(at)), ...ids));
  }
  const lengths = [main, noteStarts.at(-1) ?? 0, 0, 0, 0, 0, boxStarts.at(-1) ?? 0];
  stream.set(tables.writeBeginning(flags, version, lengths));
  return packCompound({
    WordDocument: padTo(stream, 4096),
    "0Table": tables.bytes,
    Data: joinAll(...layout.data),
    "\x05SummaryInformation": writeSummary(title, author),
  });
}

/** Writes the stream with the letters, their settings and the floating pictures. Its beginning stays empty here. */
function writeStream(
  layout: Layout,
  tables: Tables,
  isOneByte: boolean,
): { readonly stream: Bytes; readonly drawn: ReturnType<typeof drawShapes> } {
  const width = isOneByte ? 1 : 2;
  const text = isOneByte ? Uint8Array.from(Buffer.from(layout.text, "latin1")) : wide(layout.text);
  const placeOf = (letter: number): number => TEXT_AT + letter * width;
  const { letters, paragraphs } = layout;
  const firstPage = Math.ceil((TEXT_AT + text.length) / PAGE);
  tables.add(12, writePageList(letters, placeOf, firstPage));
  tables.add(13, writePageList(paragraphs, placeOf, firstPage + letters.length));
  const drawn = drawShapes(layout.shapes, (firstPage + letters.length + paragraphs.length) * PAGE);
  const stream = joinAll(
    padTo(joinAll(new Uint8Array(TEXT_AT), text), PAGE),
    ...letters.map((stretch) => writePage(stretch, placeOf, false)),
    ...paragraphs.map((stretch) => writePage(stretch, placeOf, true)),
    drawn.pictures,
  );
  return { stream, drawn };
}

/** Adds the texts that stand behind the main one, and returns where each begins, and where the last one ends. */
function addTexts(layout: Layout, texts: readonly (readonly DocLine[])[]): readonly number[] {
  const first = layout.text.length;
  const starts = [0];
  for (const lines of texts) {
    layout.add(lines);
    starts.push(layout.text.length - first);
  }
  return starts;
}

/** Writes a page of 512 bytes with the settings of one stretch. */
function writePage(
  { from, to, style, settings }: Stretch,
  placeOf: (letter: number) => number,
  isParagraph: boolean,
): Bytes {
  const page = new Uint8Array(PAGE);
  page.set(joinAll(little(placeOf(from)), little(placeOf(to))));
  const half = 128;
  page[8] = half;
  // A paragraph counts its settings in pairs of bytes, and an odd number of them has one byte less than it says.
  const own = isParagraph ? joinAll(little(style, 2), settings) : settings;
  const length = own.length % 2 === 1 ? [(own.length + 1) / 2] : [0, own.length / 2];
  page.set(isParagraph ? length : [own.length], half * 2);
  page.set(own, half * 2 + (isParagraph ? length.length : 1));
  page[PAGE - 1] = 1;
  return page;
}

function writePageList(
  stretches: readonly Stretch[],
  placeOf: (letter: number) => number,
  firstPage: number,
): Bytes {
  const places = [...stretches.map(({ from }) => from), stretches.at(-1)?.to ?? 0];
  return joinAll(
    ...places.map((letter) => little(placeOf(letter))),
    ...stretches.map((_, at) => little(firstPage + at)),
  );
}

/** One piece for the whole text. A bit says that its letters have one byte, and doubles the place. */
function writePieces(length: number, isOneByte: boolean): Bytes {
  const place = isOneByte ? 0x40_00_00_00 + TEXT_AT * 2 : TEXT_AT;
  const list = joinAll(little(0), little(length), little(0, 2), little(place), little(0, 2));
  return joinAll(Uint8Array.of(2), little(list.length), list);
}

function writeSummary(title: string, author: string): Bytes {
  const facts = [
    joinAll(little(2), little(65_001, 2), little(0, 2)),
    ...[title, author].map((fact) => {
      const letters = Buffer.from(`${fact}\0`);
      return joinAll(little(0x1e), little(letters.length), padTo(letters, 4));
    }),
  ];
  let at = 8 + facts.length * 8;
  const lines = facts.map((fact, number) => {
    const line = joinAll(little([1, 2, 4][number] ?? 0), little(at));
    at += fact.length;
    return line;
  });
  const section = joinAll(little(at), little(facts.length), ...lines, ...facts);
  return joinAll(fillPlaces(48, { 0: 0xfffe, 24: 1, 44: 48 }), section);
}
