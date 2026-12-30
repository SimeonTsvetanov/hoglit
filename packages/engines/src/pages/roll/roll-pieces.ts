// The pieces on a roll, one below the other: which of them are there, and which of those have their text.
import type { PageMark, Result, TurnWay } from "@app/core/contracts";
import {
  findPieceBeside,
  isLastPiece,
  type NearChapters,
  type PieceInBook,
} from "../near-chapters.ts";
import type { HeldLine } from "./held-line.ts";
import { createRollPiece, type PieceSurroundings, type RollPiece } from "./roll-piece.ts";
import type { RollRoom } from "./roll-room.ts";

/** What the pieces need. */
export interface PiecesParts extends Omit<PieceSurroundings, "endOthers" | "onGrown" | "marks"> {
  /** Where they stand. */
  readonly strip: HTMLElement;
  readonly chapters: NearChapters;
  readonly line: HeldLine;
  readonly room: RollRoom;
}

/** A stretch of the roll, in CSS pixels from its beginning. */
interface Stretch {
  readonly from: number;
  readonly to: number;
}

/** The pieces of one roll. No two of its works may run at the same time. */
export class RollPieces {
  readonly #parts: PiecesParts;
  readonly #around: PieceSurroundings;
  #pieces: readonly RollPiece[] = [];
  #marks: readonly PageMark[] = [];
  #room: RollRoom;

  constructor(parts: PiecesParts) {
    this.#parts = parts;
    this.#room = parts.room;
    this.#around = {
      ...parts,
      marks: () => this.#marks,
      onGrown: () => {
        this.settle();
      },
      endOthers: (self) => this.#deselectAll((piece) => piece !== self),
    };
  }

  /** All of them, also those that are empty now. */
  get all(): readonly RollPiece[] {
    return this.#pieces;
  }

  /** Takes everything off the roll but this piece, and puts it there when it is not. */
  async beginWith(at: PieceInBook): Promise<RollPiece> {
    const there = this.#pieces.find(
      ({ chapter, piece, standing }) =>
        chapter === at.chapter && piece === at.piece && standing() !== undefined,
    );
    if (there !== undefined) return there;
    this.clear();
    const piece = createRollPiece(at, this.#around);
    this.#pieces = [piece];
    this.#parts.strip.append(piece.box);
    await this.#fill(piece, at);
    return piece;
  }

  /** Lets the roll go on by one piece. Gives false where the book ends. */
  async extend(way: TurnWay): Promise<Result<boolean>> {
    const last = way === "forward" ? this.#pieces.at(-1) : this.#pieces[0];
    if (last === undefined) return { ok: true, value: false };
    const at = last.standing()?.at;
    if (at === undefined) return this.refill(last); // what stands beside it is only known with its chapter
    const beside = await findPieceBeside(at, way, this.#parts.chapters);
    if (!beside.ok) return beside;
    if (beside.value === undefined) return { ok: true, value: false };
    const next = createRollPiece(beside.value, this.#around);
    if (way === "forward") {
      this.#pieces = [...this.#pieces, next];
      last.box.after(next.box);
    } else {
      this.#pieces = [next, ...this.#pieces];
      last.box.before(next.box);
    }
    await this.#fill(next, beside.value);
    return { ok: true, value: true };
  }

  /** Puts the text back into a piece that was emptied. */
  async refill(piece: RollPiece): Promise<Result<boolean>> {
    const { chapter } = piece;
    const read = await this.#parts.chapters.get(chapter);
    if (!read.ok) return read;
    await this.#fill(piece, { chapter, pieces: read.value, piece: piece.piece });
    return { ok: true, value: true };
  }

  /** Lists those that reach into a stretch of the roll. */
  within({ from, to }: Stretch): readonly RollPiece[] {
    return this.#pieces.filter(
      ({ box: { offsetTop: top, offsetHeight: height } }) => top < to && top + height > from,
    );
  }

  /** Takes the text out of those that lie outside of a stretch. */
  emptyBeyond(stretch: Stretch): void {
    const kept = new Set(this.within(stretch));
    for (const piece of this.#pieces) {
      if (!kept.has(piece) && !piece.hasSelection()) piece.empty();
    }
  }

  /** Dresses them all, once the font has come. */
  async wear(room: RollRoom): Promise<void> {
    // An empty one is as high as it was in the old dress. They stand only at the two ends of the roll, so none is missed.
    this.#parts.line.settle(() => {
      for (const piece of this.#pieces) if (piece.standing() === undefined) piece.box.remove();
    });
    this.#pieces = this.#pieces.filter((piece) => piece.standing() !== undefined);
    for (const piece of this.#pieces) await piece.standing()?.bringFont(room);
    this.#room = room;
    for (const piece of this.#pieces) piece.standing()?.wear(room);
    this.settle();
  }

  /** Gives each the height of its text, and the reader the line that he reads. */
  settle(): void {
    this.#parts.line.settle(() => {
      for (const piece of this.#pieces) piece.fit();
    });
  }

  mark(marks: readonly PageMark[]): void {
    this.#marks = marks;
    for (const piece of this.#pieces) piece.standing()?.marks.set(marks);
  }

  /** Draws the pictures around the window. */
  drawPictures(from: number): void {
    for (const { box, standing } of this.#pieces) {
      standing()?.drawPictures(from - box.offsetTop, this.#room.height);
    }
  }

  /** Says whether the roll goes to the end of the book. */
  hasEnd(): boolean {
    const at = this.#pieces.at(-1)?.standing()?.at;
    return at !== undefined && isLastPiece(at, this.#parts.chapters);
  }

  hasSelection(): boolean {
    return this.#pieces.some((piece) => piece.hasSelection());
  }

  deselect(): void {
    this.#deselectAll(() => true);
  }

  /** Takes all of them off the roll. */
  clear(): void {
    this.#parts.line.letGo();
    for (const piece of this.#pieces) {
      piece.empty();
      piece.box.remove();
    }
    this.#pieces = [];
  }

  /** Returns whether something was selected. */
  #deselectAll(isMeant: (piece: RollPiece) => boolean): boolean {
    const selected = this.#pieces.filter((piece) => isMeant(piece) && piece.hasSelection());
    for (const piece of selected) piece.deselect();
    return selected.length > 0;
  }

  async #fill(piece: RollPiece, at: PieceInBook): Promise<void> {
    await piece.fill(at, this.#room);
    this.settle(); // in the same breath, so that nobody sees the text jump
  }
}
