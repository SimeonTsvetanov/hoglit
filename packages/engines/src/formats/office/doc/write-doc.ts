// Writes the blocks of a DOC: its letters one after another, with the looks that hold where they stand. The same way serves the main text, a
// note and a box.
import { type Content, makeElement } from "@app/engines/books";
import { type CountedList, type CountLine, createListCounter } from "../count-lists.ts";
import { goalOfField } from "../field-link.ts";
import { createNoteMarks, type NoteMarks } from "../note-marks.ts";
import { markPlace } from "../paragraphs.ts";
import { Story } from "../story.ts";
import { type DocLetters, findPart } from "./doc-letters.ts";
import {
  applyToLetters,
  applyToParagraph,
  type DocParagraph,
  type LetterLook,
} from "./doc-looks.ts";
import type { DocPicture, DocPictures } from "./doc-pictures.ts";
import type { DocPlaces, TextPart } from "./doc-places.ts";
import type { Run } from "./doc-runs.ts";
import type { DocStyle } from "./doc-styles.ts";

/** All that is known of a document before its blocks are written. */
export interface DocSource {
  readonly letters: DocLetters;
  readonly letterRuns: readonly Run[];
  readonly paragraphRuns: readonly Run[];
  readonly styleOf: (id: number) => DocStyle;
  readonly lists: ReadonlyMap<string, CountedList>;
  readonly places: DocPlaces;
  /** The pictures in a line, by their place in the stream of the data. */
  readonly linePictures: ReadonlyMap<number, DocPicture>;
  readonly pictures: DocPictures;
}

/** Signs in the text that are no letters. */
const SIGN = {
  picture: "\x01",
  note: "\x02",
  cell: "\x07",
  shape: "\x08",
  line: "\x0b",
  page: "\x0c",
  column: "\x0e",
  paragraph: "\r",
  fieldOpens: "\x13",
  fieldShows: "\x14",
  fieldCloses: "\x15",
} as const;

/** Letters that Word writes in its own way, and how everybody else does. */
const LETTERS: ReadonlyMap<string, string> = new Map([
  ["\t", "\u2003"],
  ["\x1e", "\u2011"],
  ["\x1f", "\u00ad"],
  ["\xa0", "\u00a0"],
]);
/** A box can hang in a box. A wrong file could do so without an end. */
const MOST_DEPTH = 5;

/** A place where Word puts in what a program finds out: first the program, then what it found. */
interface Field {
  program: string;
  isShown: boolean;
}

/** Writes the blocks of one document. */
export class DocWriter {
  readonly #source: DocSource;
  readonly #count: CountLine;
  readonly #notes: NoteMarks;
  /** How many letters each language has, by its number. */
  readonly #languages = new Map<number, number>();
  #fields: Field[] = [];
  #depth = 0;

  constructor(source: DocSource) {
    this.#source = source;
    this.#count = createListCounter(source.lists);
    this.#notes = createNoteMarks((id) => {
      const part = source.places.notes.get(Number(id));
      return part && this.#writeNote(part);
    });
  }

  get notes(): NoteMarks["notes"] {
    return this.#notes.notes;
  }

  /** The number of the language that most letters have, or 0. */
  get language(): number {
    const [first] = [...this.#languages].sort(([, one], [, other]) => other - one);
    return first?.[0] ?? 0;
  }

  /** Writes a note, which begins with its own mark and a blank. The reader puts a mark of its own there. */
  #writeNote({ from, to }: TextPart): Content {
    const own = OWN_MARK.exec(this.#source.letters.text.slice(from, Math.min(to, from + 3)));
    return this.write({ from: from + (own?.[0].length ?? 0), to });
  }

  /** Writes a part of the text. It calls itself for a note and a box. */
  write({ from, to }: TextPart): Content {
    if (this.#depth >= MOST_DEPTH) return [];
    this.#depth += 1;
    const around = this.#fields;
    this.#fields = [];
    const story = new Story();
    const { text } = this.#source.letters;
    const end = Math.min(to, text.length);
    let paragraph = this.#paragraphAt(from);
    for (let at = from; at < end;) {
      const stop = findEnd(text, at, end);
      const { look, letters } = this.#paragraphAt(stop);
      paragraph = { look, letters };
      this.#writeLetters(story, { from: at, to: stop }, letters);
      this.#endParagraph(story, text.charAt(stop), look);
      at = stop + 1;
    }
    this.#fields = around;
    this.#depth -= 1;
    return story.finish(paragraph.look);
  }

  /** A paragraph is described by the sign at its end. */
  #paragraphAt(at: number): { readonly look: DocParagraph; readonly letters: LetterLook } {
    const { letters, paragraphRuns, styleOf } = this.#source;
    const piece = letters.pieceAt(at);
    const run = piece && findPart(paragraphRuns, piece.place + (at - piece.from) * piece.width);
    const style = styleOf(run?.style ?? 0);
    const look =
      run === undefined ? style.paragraph : applyToParagraph(style.paragraph, run.settings);
    return {
      look: piece === undefined ? look : applyToParagraph(look, piece.settings),
      letters: style.letters,
    };
  }

  #endParagraph(story: Story, sign: string, look: DocParagraph): void {
    if (look.endsInnerRow) return;
    if (sign === SIGN.cell) {
      if (look.endsRow) story.endRow();
      else story.endCell(look);
      return;
    }
    const hasList = look.list > 0 && !look.isContents && story.hasText;
    const number = hasList ? this.#count(String(look.list), look.depth) : undefined;
    if (number !== undefined) story.addToLabel(number.type === undefined ? "\u2022" : number.label);
    if (sign === SIGN.page && !story.hasText) return;
    story.endParagraph(look);
  }

  /** Writes what stands between two ends of paragraphs, each time so much as looks the same. */
  #writeLetters(story: Story, { from, to }: TextPart, ofStyle: LetterLook): void {
    for (let at = from; at < to;) {
      const { look, end } = this.#lookAt(at, ofStyle);
      const stop = Math.min(to, Math.max(end, at + 1));
      for (const { from: start, to: until } of cutAtSigns(this.#source.letters.text, at, stop)) {
        this.#writePart(story, { from: start, to: until }, look);
      }
      at = stop;
    }
  }

  /** How a letter looks, and the first one behind it that may look different. */
  #lookAt(at: number, ofStyle: LetterLook): { readonly look: LetterLook; readonly end: number } {
    const { letters, letterRuns, styleOf } = this.#source;
    const piece = letters.pieceAt(at);
    if (piece === undefined) return { look: ofStyle, end: at + 1 };
    const place = piece.place + (at - piece.from) * piece.width;
    const run = findPart(letterRuns, place);
    if (run === undefined) return { look: applyToLetters(ofStyle, piece.settings), end: at + 1 };
    const named = applyToLetters(ofStyle, run.settings).style;
    const style = named === 0 ? ofStyle : applyToLetters(ofStyle, styleOf(named).settings);
    return {
      look: applyToLetters(applyToLetters(style, run.settings), piece.settings),
      end: Math.min(piece.to, at + Math.ceil((run.to - place) / piece.width)),
    };
  }

  /** Writes one sign, or letters without a sign. */
  #writePart(story: Story, { from, to }: TextPart, look: LetterLook): void {
    for (const name of this.#source.places.goals.get(from) ?? []) {
      story.add({ node: markPlace(name), marks: NO_MARKS });
    }
    const written = this.#source.letters.text.slice(from, to);
    if (this.#takeField(written)) return;
    // What a field shows inside the program of another one belongs to that program.
    const field = this.#fields.find(({ isShown }) => !isShown);
    if (field !== undefined) {
      field.program += written;
      return;
    }
    if (look.isHidden) return;
    const node = this.#nodeOf(written, from, look, story);
    if (node === undefined) return;
    const goal = this.#fields.map(({ program }) => goalOfField(program)).findLast(Boolean);
    story.add({ node, marks: look.marks, goal });
  }

  #takeField(sign: string): boolean {
    if (sign === SIGN.fieldOpens) this.#fields.push({ program: "", isShown: false });
    else if (sign === SIGN.fieldCloses) this.#fields.pop();
    else if (sign === SIGN.fieldShows) {
      const field = this.#fields.at(-1);
      if (field !== undefined) field.isShown = true;
    } else return false;
    return true;
  }

  /** Makes what stands for a sign, or for letters. Nothing for a sign that only Word understands. */
  #nodeOf(
    written: string,
    at: number,
    look: LetterLook,
    story: Story,
  ): Content[number] | undefined {
    const { places, linePictures } = this.#source;
    if (written === SIGN.line) return makeElement("br");
    if (written === SIGN.note) return this.#notes.ask(String(at));
    if (written === SIGN.picture) return this.#showPicture(linePictures.get(look.picture ?? -1));
    if (written === SIGN.shape) {
      const box = places.boxes.get(at);
      if (box !== undefined) story.putBeside(this.write(box));
      return this.#showPicture(places.shapes.get(at));
    }
    if (look.isSign) return "\u2022";
    this.#languages.set(look.language, (this.#languages.get(look.language) ?? 0) + written.length);
    const letters = written.replaceAll(UNUSUAL, (sign) => LETTERS.get(sign) ?? "");
    return letters === "" ? undefined : letters;
  }

  #showPicture(picture: DocPicture | undefined): Content[number] | undefined {
    if (picture === undefined) return undefined;
    return makeElement("img", { src: this.#source.pictures.add(picture), alt: "" });
  }
}

const NO_MARKS = new Set<never>();
// eslint-disable-next-line no-control-regex -- these are the signs of Word
const OWN_MARK = /^\x02?[ \t]*/;
// eslint-disable-next-line no-control-regex -- these are the signs of Word
const UNUSUAL = /[\0-\x1f\xa0]/g;
// eslint-disable-next-line no-control-regex -- these are the signs of Word
const ENDS = /[\x07\f\r\x0e]/g;
// eslint-disable-next-line no-control-regex -- these are the signs of Word
const ALONE = /[\x01\x02\x08\v\x13-\x15]/g;

/** Returns where the paragraph ends that begins at a letter. */
function findEnd(text: string, from: number, end: number): number {
  ENDS.lastIndex = from;
  const found = ENDS.exec(text)?.index ?? end;
  return Math.min(found, end);
}

/** Cuts letters so that each sign stands alone. */
function* cutAtSigns(text: string, from: number, to: number): Generator<TextPart> {
  let at = from;
  const signs = [...text.slice(from, to).matchAll(ALONE)];
  for (const { index } of signs) {
    const sign = from + index;
    if (sign > at) yield { from: at, to: sign };
    yield { from: sign, to: sign + 1 };
    at = sign + 1;
  }
  if (at < to) yield { from: at, to };
}
