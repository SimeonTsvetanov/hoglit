// Reads the letters of a page, which are packed as JB2: each shape is written once, and then only where it stands again. A shape that is a
// little different from an earlier one is written as the difference. Pages that belong together have a list of shapes in common.
import type { Bytes } from "@app/core/contracts";
import { ZpDecoder } from "../coder/zp-decoder.ts";
import { MOST_LETTERS, MOST_POINTS, MOST_POINTS_OF_LETTERS } from "../limits.ts";
import { type Distance, LinePlaces } from "./line-places.ts";
import { createHabits, MOST, type NumberHabits, readNumber } from "./read-number.ts";
import { NEIGHBOURS, NEIGHBOURS_OF_TWO, readPoints, refinePoints } from "./read-points.ts";
import { createShape, findInk, type Shape } from "./shape.ts";

/** A shape on the page. Its lower left point is counted from 0. */
export interface Letter {
  readonly shape: Shape;
  readonly left: number;
  readonly bottom: number;
}

/** What one part holds. */
export interface Letters {
  readonly width: number;
  readonly height: number;
  readonly letters: readonly Letter[];
  /** All shapes, for the pages that have them in common. */
  readonly shapes: readonly Shape[];
}

/** What a record does, by its number. */
const [START, RESET, COMMENT, END] = [0, 9, 10, 11];
/** Whether a record of each number, from 1 to 8, draws its shape on the page, and whether it keeps it for later. */
const DRAWS = [false, true, false, true, true, false, true, true, true];
const KEEPS = [false, true, true, false, true, true, false, false, false];
const [REFINED_FROM, REPEATED, STAIN] = [4, 7, 8];

/** Reads a part with letters. Returns `undefined` when it is broken or too large. */
export function readLetters(bytes: Bytes, shared: readonly Shape[] = []): Letters | undefined {
  return new LetterReader(bytes, shared).read();
}

class LetterReader {
  readonly #coder: ZpDecoder;
  readonly #shared: readonly Shape[];
  readonly #shapes: Shape[] = [];
  readonly #letters: Letter[] = [];
  /** What the coder has learned about each kind of number. */
  #habits = new Map<string, NumberHabits>();
  readonly #flags = new Uint8Array(2);
  readonly #alone = new Uint8Array(NEIGHBOURS);
  readonly #refined = new Uint8Array(NEIGHBOURS_OF_TWO);
  #size = { width: 0, height: 0 };
  #places = new LinePlaces(0);
  /** So many points it has read and drawn. */
  #work = 0;

  constructor(bytes: Bytes, shared: readonly Shape[]) {
    this.#coder = new ZpDecoder(bytes);
    this.#shared = shared;
  }

  read(): Letters | undefined {
    if (!this.#start()) return undefined;
    for (let kind = this.#readKind(); kind !== END; kind = this.#readKind()) {
      if (kind === RESET) this.#habits = new Map();
      else if (kind === COMMENT) this.#skipComment();
      else if (kind === START || !this.#readLetter(kind)) return undefined;
      if (this.#coder.isLost || this.#letters.length > MOST_LETTERS) return undefined;
    }
    return { ...this.#size, letters: this.#letters, shapes: this.#shapes };
  }

  /** Reads which shapes are known from elsewhere, and the size of the page: 0 in a list of shapes. */
  #start(): boolean {
    let kind = this.#readKind();
    if (kind === RESET) {
      const count = this.#read("shared", 0);
      if (count > this.#shared.length) return false;
      for (const shape of this.#shared.slice(0, count)) this.#shapes.push(shape);
      kind = this.#readKind();
    }
    const width = this.#read("size", 0);
    const height = this.#read("size", 0);
    this.#coder.decide(this.#flags, 0); // a second round of points, which no version of the format has
    this.#size = { width, height };
    this.#places = new LinePlaces(height);
    return kind === START && width * height <= MOST_POINTS;
  }

  #readLetter(kind: number): boolean {
    if (kind === REPEATED) {
      const shape = this.#readEarlier();
      if (shape === undefined) return false;
      return this.#draw({ shape, ...this.#readPlace(shape) });
    }
    const whole = kind >= REFINED_FROM && kind < REPEATED ? this.#refine() : this.#readShape();
    if (whole === undefined) return false;
    const { shape, left, bottom } = findInk(whole);
    if (DRAWS[kind] === true) {
      const place = kind === STAIN ? this.#readFreePlace(whole) : this.#readPlace(whole);
      if (!this.#draw({ shape, left: place.left + left, bottom: place.bottom + bottom })) {
        return false;
      }
    }
    if (KEEPS[kind] === true) this.#shapes.push(shape);
    return true;
  }

  #readShape(): Shape | undefined {
    const width = this.#read("width", 0);
    const shape = this.#makeShape(width, this.#read("height", 0));
    if (shape !== undefined) readPoints(this.#coder, this.#alone, shape);
    return shape;
  }

  #refine(): Shape | undefined {
    const earlier = this.#readEarlier();
    if (earlier === undefined) return undefined;
    const width = earlier.width + this.#read("width more", -MOST - 1);
    const shape = this.#makeShape(width, earlier.height + this.#read("height more", -MOST - 1));
    if (shape !== undefined) refinePoints(this.#coder, this.#refined, shape, earlier);
    return shape;
  }

  #readEarlier(): Shape | undefined {
    const last = this.#shapes.length - 1;
    return last < 0 ? undefined : this.#shapes[this.#read("earlier", 0, last)];
  }

  /** Makes room for a shape, unless the file asks for more than any page needs. */
  #makeShape(width: number, height: number): Shape | undefined {
    if (width < 0 || height < 0 || !this.#canWork(width * height)) return undefined;
    return createShape(width, height);
  }

  #canWork(points: number): boolean {
    this.#work += points;
    return this.#work <= MOST_POINTS_OF_LETTERS;
  }

  #readPlace(size: Shape): { readonly left: number; readonly bottom: number } {
    const beginsLine = this.#coder.decide(this.#flags, 1) === 1;
    const line = beginsLine ? "line " : "";
    const distance: Distance = {
      beginsLine,
      across: this.#read(`${line}across`, -MOST - 1),
      up: this.#read(`${line}up`, -MOST - 1),
    };
    const { left, bottom } = this.#places.place(distance, size);
    return { left: left - 1, bottom: bottom - 1 };
  }

  /** A stain stands where it stands, and no letter is measured from it. */
  #readFreePlace({ height }: Shape): { readonly left: number; readonly bottom: number } {
    const left = this.#read("column", 1, this.#size.width);
    const top = this.#read("row", 1, this.#size.height);
    return { left: left - 1, bottom: top - height };
  }

  #draw(letter: Letter): boolean {
    this.#letters.push(letter);
    return this.#canWork(letter.shape.width * letter.shape.height);
  }

  #skipComment(): void {
    const length = this.#read("comment", 0);
    for (let at = 0; at < length && !this.#coder.isLost; at += 1) this.#read("letter", 0, 255);
  }

  readonly #readKind = (): number => this.#read("kind", 0, END);

  #read(name: string, from: number, to = MOST): number {
    let habits = this.#habits.get(name);
    if (habits === undefined) {
      habits = createHabits();
      this.#habits.set(name, habits);
    }
    return readNumber(this.#coder, habits, { from, to });
  }
}
